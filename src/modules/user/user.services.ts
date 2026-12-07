import { randomInt } from "node:crypto"
import { OAuth2Client, TokenPayload } from "google-auth-library"
import { HydratedDocument, Types } from "mongoose"
import envConfig from "../../config/env.config"
import { UserRepo } from "../../DB/repo/user.repo"
import { checkSession, decodeToken, TokenEnum } from "../../middlewares/auth.middleware"
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
  UnAuthorizedException,
} from "../../utils/errorHandling/error.class"
import { compareHash } from "../../utils/security/hash"
import { OtpEnum, sendOtp, verifyOtp } from "../../utils/security/otp"
import { createSession } from "../../utils/security/token"
import { del, deleteByPattern, userSessionJwtIdKey, userSessionsPattern } from "../../utils/redis.services"
import {
  ConfirmEmailDTO,
  EmailDTO,
  IUser,
  ProviderEnum,
  ResetPasswordDTO,
  SearchDTO,
  SignupDTO,
  UpdatePasswordDTO,
  UpdateProfileDTO,
  UpdateSettingsDTO,
} from "./user.types"

type UserDoc = HydratedDocument<IUser>

const publicFields = { userName: 1, firstName: 1, lastName: 1, profilePicture: 1, isPrivate: 1 }

const visibleUsers = { blockedAt: null, isEmailVerified: true }

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

const includesId = (ids: Types.ObjectId[], id: Types.ObjectId) => ids.some((item) => item.equals(id))

class UserService {
  userRepo = new UserRepo()
  googleClient = new OAuth2Client()

  constructor() { }

  async signupService(data: SignupDTO) {
    const { email, userName } = data

    const exists = await this.userRepo.findOne({ $or: [{ email }, { userName }] }, { email: 1 })
    if (exists) {
      throw new ConflictException({ message: exists.email === email ? "Email already exists" : "User name already taken" })
    }

    const user = await this.userRepo.create(data)

    await sendOtp({ email, type: OtpEnum.CONFIRM_EMAIL })

    return { data: user }
  }

  async loginService(identifier: string, password: string) {
    const user = await this.userRepo.findOne({
      $or: [
        { email: identifier },
        { userName: identifier },
      ],
    })

    if (!user) {
      throw new BadRequestException({ message: "Invalid credentials" })
    }

    if (user.provider !== ProviderEnum.SYSTEM || !user.password) {
      throw new BadRequestException({ message: "This account uses Google sign-in" })
    }

    const isPasswordMatch = await compareHash(password, user.password)
    if (!isPasswordMatch) {
      throw new BadRequestException({ message: "Invalid credentials" })
    }

    if (!user.isEmailVerified) throw new ForbiddenException({ message: "Please confirm your email first" })
    if (user.blockedAt) throw new ForbiddenException({ message: "This account is blocked" })

    return { data: await createSession(user._id.toString()) }
  }

  async signupWithGmailService(idToken: string) {
    let payload: TokenPayload | undefined
    try {
      const ticket = await this.googleClient.verifyIdToken({ idToken, audience: envConfig.google.CLIENT_ID })
      payload = ticket.getPayload()
    } catch {
      throw new UnAuthorizedException({ message: "Invalid Google token" })
    }

    if (!payload?.email || !payload.email_verified) {
      throw new BadRequestException({ message: "Google account email is not verified" })
    }

    let user = await this.userRepo.findByEmail(payload.email)
    let isNew = false

    if (user && user.provider !== ProviderEnum.GOOGLE) {
      throw new ConflictException({ message: "This email is registered with a password, log in with it instead" })
    }

    if (!user) {
      isNew = true
      user = await this.userRepo.create({
        firstName: payload.given_name ?? payload.name ?? "User",
        lastName: payload.family_name ?? payload.given_name ?? "User",
        userName: await this.generateUserName(payload.email),
        email: payload.email,
        provider: ProviderEnum.GOOGLE,
        isEmailVerified: true,
        profilePicture: payload.picture,
      })
    }

    if (user.blockedAt) throw new ForbiddenException({ message: "This account is blocked" })

    return { data: await createSession(user._id.toString()), status: isNew ? 201 : 200 }
  }

  private async generateUserName(email: string) {
    const base = (email.split("@")[0].toLowerCase().replace(/[^a-z0-9_.]/g, "") || "user").slice(0, 20).padEnd(3, "0")

    for (let i = 0; i < 10; i++) {
      const candidate = i === 0 ? base : `${base}${randomInt(1000, 10000)}`
      if (!(await this.userRepo.findOne({ userName: candidate }, { _id: 1 }))) return candidate
    }

    return `${base}${Date.now()}`
  }

  async confirmEmailService({ email, otp }: ConfirmEmailDTO) {
    const user = await this.userRepo.findByEmail(email, { provider: ProviderEnum.SYSTEM })
    if (!user) throw new NotFoundException({ message: "User not found" })
    if (user.isEmailVerified) throw new BadRequestException({ message: "Email is already confirmed" })

    await verifyOtp({ email, type: OtpEnum.CONFIRM_EMAIL, otp })

    user.isEmailVerified = true
    await user.save()
  }

  async resendConfirmEmailOtpService({ email }: EmailDTO) {
    const user = await this.userRepo.findByEmail(email, { provider: ProviderEnum.SYSTEM })
    if (!user) throw new NotFoundException({ message: "User not found" })
    if (user.isEmailVerified) throw new BadRequestException({ message: "Email is already confirmed" })

    await sendOtp({ email, type: OtpEnum.CONFIRM_EMAIL })
  }

  async forgetPasswordService({ email }: EmailDTO) {
    const user = await this.userRepo.findByEmail(email, { provider: ProviderEnum.SYSTEM, blockedAt: null })
    if (user) await sendOtp({ email, type: OtpEnum.RESET_PASSWORD })
  }

  async resetPasswordService({ email, otp, password }: ResetPasswordDTO) {
    const user = await this.userRepo.findByEmail(email, { provider: ProviderEnum.SYSTEM })
    if (!user) throw new BadRequestException({ message: "Invalid or expired code" })

    await verifyOtp({ email, type: OtpEnum.RESET_PASSWORD, otp })

    user.password = password
    await user.save()

    await deleteByPattern(userSessionsPattern(user._id.toString()))
  }

  async refreshToken(authorization?: string) {
    const { userId, jti } = await decodeToken({ authorization, tokenType: TokenEnum.refresh })
    await checkSession({ userId, jti })

    await del(userSessionJwtIdKey({ userId, jti }))

    return { data: await createSession(userId) }
  }

  async logoutService(user: UserDoc, jti: string) {
    await del(userSessionJwtIdKey({ userId: user._id.toString(), jti }))
  }

  async logoutAllService(user: UserDoc) {
    await deleteByPattern(userSessionsPattern(user._id.toString()))
  }

  async updateProfileService(user: UserDoc, data: UpdateProfileDTO) {
    if (data.userName && data.userName !== user.userName) {
      if (await this.userRepo.findOne({ userName: data.userName }, { _id: 1 })) {
        throw new ConflictException({ message: "User name already taken" })
      }
    }

    user.set(data)
    await user.save()

    return user
  }

  async updatePasswordService(user: UserDoc, { oldPassword, password }: UpdatePasswordDTO) {
    if (!user.password) throw new BadRequestException({ message: "This account uses Google sign-in" })

    if (!(await compareHash(oldPassword, user.password))) {
      throw new BadRequestException({ message: "Old password is incorrect" })
    }

    user.password = password
    await user.save()

    await deleteByPattern(userSessionsPattern(user._id.toString()))

    return createSession(user._id.toString())
  }

  async updateSettingsService(user: UserDoc, { isPrivate, showEmail }: UpdateSettingsDTO) {
    const pendingRequests = [...user.followRequests]

    if (isPrivate !== undefined) user.isPrivate = isPrivate
    if (showEmail !== undefined) user.showEmail = showEmail

    if (isPrivate === false && pendingRequests.length) {
      user.followers.push(...pendingRequests.filter((id) => !includesId(user.followers, id)))
      user.followRequests = []
    }

    await user.save()

    if (isPrivate === false && pendingRequests.length) {
      await this.userRepo.updateMany({ _id: { $in: pendingRequests } }, { $addToSet: { following: user._id } })
    }

    return { isPrivate: user.isPrivate, showEmail: user.showEmail }
  }

  private async findVisibleUser(userId: string) {
    const user = await this.userRepo.findById(userId)
    if (!user || user.blockedAt) throw new NotFoundException({ message: "User not found" })
    return user
  }

  private canSeeConnections(viewer: UserDoc, target: UserDoc) {
    return viewer._id.equals(target._id) || !target.isPrivate || includesId(target.followers, viewer._id)
  }

  async getUserProfileService(viewer: UserDoc, userId: string) {
    const target = await this.findVisibleUser(userId)

    if (viewer._id.equals(target._id)) return target

    const isFollowing = includesId(target.followers, viewer._id)
    const profile: Record<string, unknown> = {
      _id: target._id,
      userName: target.userName,
      fullName: target.fullName,
      bio: target.bio,
      profilePicture: target.profilePicture,
      coverPicture: target.coverPicture,
      isPrivate: target.isPrivate,
      followersCount: target.followers.length,
      followingCount: target.following.length,
      isFollowing,
      isFollowRequested: includesId(target.followRequests, viewer._id),
      followsYou: includesId(target.following, viewer._id),
    }

    if (target.showEmail) profile.email = target.email

    if (this.canSeeConnections(viewer, target)) {
      profile.gender = target.gender
      profile.age = target.age
    }

    return profile
  }

  async getConnectionsService(viewer: UserDoc, userId: string, type: "followers" | "following") {
    const target = await this.findVisibleUser(userId)

    if (!this.canSeeConnections(viewer, target)) {
      throw new ForbiddenException({ message: "This account is private" })
    }

    return this.userRepo.find({ _id: { $in: target[type] }, blockedAt: null }, publicFields)
  }

  async followService(user: UserDoc, userId: string) {
    if (user._id.equals(userId)) throw new BadRequestException({ message: "You cannot follow yourself" })

    const target = await this.findVisibleUser(userId)

    if (includesId(target.followers, user._id)) throw new ConflictException({ message: "You already follow this user" })

    if (target.isPrivate) {
      if (includesId(target.followRequests, user._id)) {
        throw new ConflictException({ message: "Follow request already sent" })
      }
      await this.userRepo.updateOne({ _id: target._id }, { $addToSet: { followRequests: user._id } })
      return { msg: "Follow request sent", requested: true }
    }

    await this.userRepo.updateOne({ _id: target._id }, { $addToSet: { followers: user._id } })
    await this.userRepo.updateOne({ _id: user._id }, { $addToSet: { following: target._id } })

    return { msg: "Followed", requested: false }
  }

  async unfollowService(user: UserDoc, userId: string) {
    const target = await this.findVisibleUser(userId)

    const result = await this.userRepo.updateOne(
      { _id: target._id, $or: [{ followers: user._id }, { followRequests: user._id }] },
      { $pull: { followers: user._id, followRequests: user._id } },
    )
    if (!result.matchedCount) throw new BadRequestException({ message: "You do not follow this user" })

    await this.userRepo.updateOne({ _id: user._id }, { $pull: { following: target._id } })
  }

  async followRequestsService(user: UserDoc) {
    return this.userRepo.find({ _id: { $in: user.followRequests }, blockedAt: null }, publicFields)
  }

  async acceptFollowRequestService(user: UserDoc, userId: string) {
    const requesterId = new Types.ObjectId(userId)
    if (!includesId(user.followRequests, requesterId)) throw new NotFoundException({ message: "Follow request not found" })

    await this.userRepo.updateOne(
      { _id: user._id },
      { $pull: { followRequests: requesterId }, $addToSet: { followers: requesterId } },
    )
    await this.userRepo.updateOne({ _id: requesterId }, { $addToSet: { following: user._id } })
  }

  async rejectFollowRequestService(user: UserDoc, userId: string) {
    const requesterId = new Types.ObjectId(userId)
    const result = await this.userRepo.updateOne(
      { _id: user._id, followRequests: requesterId },
      { $pull: { followRequests: requesterId } },
    )

    if (!result.matchedCount) throw new NotFoundException({ message: "Follow request not found" })
  }

  async searchService(user: UserDoc, { q, page, limit }: SearchDTO) {
    const words = q.split(/\s+/).map((word) => new RegExp(escapeRegex(word), "i"))

    return this.userRepo.paginate({
      filter: {
        ...visibleUsers,
        _id: { $ne: user._id },
        $and: words.map((word) => ({ $or: [{ userName: word }, { firstName: word }, { lastName: word }] })),
      },
      projection: publicFields,
      sort: { userName: 1 },
      page,
      limit,
    })
  }

  async suggestionsService(user: UserDoc, limit: number) {
    const exclude = [user._id, ...user.following]

    const mutual = await this.userRepo.aggregate<Record<string, unknown> & { _id: Types.ObjectId }>([
      { $match: { _id: { $in: user.following } } },
      { $unwind: "$following" },
      { $match: { following: { $nin: exclude } } },
      { $group: { _id: "$following", mutualCount: { $sum: 1 } } },
      { $lookup: { from: "users", localField: "_id", foreignField: "_id", as: "user" } },
      { $unwind: "$user" },
      { $match: { "user.blockedAt": null, "user.isEmailVerified": true, "user.followRequests": { $ne: user._id } } },
      { $sort: { mutualCount: -1, _id: 1 } },
      { $limit: limit },
      {
        $project: {
          userName: "$user.userName",
          firstName: "$user.firstName",
          lastName: "$user.lastName",
          profilePicture: "$user.profilePicture",
          isPrivate: "$user.isPrivate",
          mutualCount: 1,
        },
      },
    ])

    if (mutual.length >= limit) return mutual

    const popular = await this.userRepo.aggregate<Record<string, unknown>>([
      {
        $match: {
          ...visibleUsers,
          _id: { $nin: [...exclude, ...mutual.map((item) => item._id)] },
          followRequests: { $ne: user._id },
        },
      },
      { $addFields: { followersCount: { $size: "$followers" } } },
      { $sort: { followersCount: -1, _id: 1 } },
      { $limit: limit - mutual.length },
      { $project: { ...publicFields, mutualCount: { $literal: 0 } } },
    ])

    return [...mutual, ...popular]
  }
}

export default new UserService()
