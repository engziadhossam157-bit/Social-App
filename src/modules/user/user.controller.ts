import { Router } from "express"
import userServices from "./user.services"
import * as validators from "./user.validation"
import { auth } from "../../middlewares/auth.middleware"
import { validation } from "../../middlewares/validation.middleware"
import { successRes } from "../../utils/success.res"
import { IRequest } from "../../utils/errorHandling/types"
import { SearchDTO } from "./user.types"

export const routes = {
  base: "/users",
  signup: "/signup",
  signupGmail: "/signup/gmail",
  login: "/login",
  confirmEmail: "/confirm-email",
  resendConfirmEmailOtp: "/resend-confirm-email-otp",
  refreshToken: "/refresh-token",
  forgetPassword: "/forget-password",
  resetPassword: "/reset-password",
  logout: "/logout",
  logoutAll: "/logout-all-devices",
  profile: "/profile",
  updatePassword: "/update-password",
  settings: "/settings",
  search: "/search",
  suggestions: "/suggestions",
  followRequests: "/follow-requests",
  followRequest: "/follow-requests/:userId",
  acceptFollowRequest: "/follow-requests/:userId/accept",
  follow: "/:userId/follow",
  followers: "/:userId/followers",
  following: "/:userId/following",
  userProfile: "/:userId",
}

const router = Router()

router.get("/", (req, res) => {
  res.json({ msg: "user module" })
})

router.post(routes.signup, validation(validators.signup), successRes(async (req) => {
  const { body } = req
  const { data } = await userServices.signupService(body)
  return { data, msg: "Account created, check your email for the confirmation code", status: 201 }
}))

router.post(routes.signupGmail, validation(validators.signupGmail), successRes(async (req) => {
  const { data, status } = await userServices.signupWithGmailService(req.body.idToken)
  return { data, status }
}))

router.post(routes.login, validation(validators.login), successRes(async (req) => {
  const { identifier, password } = req.body
  const { data } = await userServices.loginService(identifier, password)
  return { data }
}))

router.patch(routes.confirmEmail, validation(validators.confirmEmail), successRes(async (req) => {
  await userServices.confirmEmailService(req.body)
  return { msg: "Email confirmed" }
}))

router.post(routes.resendConfirmEmailOtp, validation(validators.emailOnly), successRes(async (req) => {
  await userServices.resendConfirmEmailOtpService(req.body)
  return { msg: "A new code was sent to your email" }
}))

router.post(routes.refreshToken, successRes(async (req) => {
  const { data } = await userServices.refreshToken(req.headers.authorization)
  return { data }
}))

router.post(routes.forgetPassword, validation(validators.emailOnly), successRes(async (req) => {
  await userServices.forgetPasswordService(req.body)
  return { msg: "If this email is registered, a reset code was sent to it" }
}))

router.patch(routes.resetPassword, validation(validators.resetPassword), successRes(async (req) => {
  await userServices.resetPasswordService(req.body)
  return { msg: "Password reset, please log in again" }
}))

router.post(routes.logout, auth, successRes(async (req) => {
  const { user, jti } = req as IRequest
  await userServices.logoutService(user, jti)
  return { msg: "Logged out" }
}))

router.post(routes.logoutAll, auth, successRes(async (req) => {
  const { user } = req as IRequest
  await userServices.logoutAllService(user)
  return { msg: "Logged out from all devices" }
}))

router.get(routes.profile, auth, successRes(async (req) => {
  const { user } = req as IRequest
  return { data: user }
}))

router.patch(routes.profile, auth, validation(validators.updateProfile), successRes(async (req) => {
  const { user } = req as IRequest
  return { data: await userServices.updateProfileService(user, req.body) }
}))

router.patch(routes.updatePassword, auth, validation(validators.updatePassword), successRes(async (req) => {
  const { user } = req as IRequest
  return { data: await userServices.updatePasswordService(user, req.body), msg: "Password updated, other devices were logged out" }
}))

router.patch(routes.settings, auth, validation(validators.updateSettings), successRes(async (req) => {
  const { user } = req as IRequest
  return { data: await userServices.updateSettingsService(user, req.body) }
}))

router.get(routes.search, auth, validation(validators.search), successRes(async (req) => {
  const { user } = req as IRequest
  return { data: await userServices.searchService(user, req.query as unknown as SearchDTO) }
}))

router.get(routes.suggestions, auth, validation(validators.suggestions), successRes(async (req) => {
  const { user } = req as IRequest
  return { data: await userServices.suggestionsService(user, Number(req.query.limit)) }
}))

router.get(routes.followRequests, auth, successRes(async (req) => {
  const { user } = req as IRequest
  return { data: await userServices.followRequestsService(user) }
}))

router.post(routes.acceptFollowRequest, auth, validation(validators.userIdParams), successRes(async (req) => {
  const { user } = req as IRequest
  await userServices.acceptFollowRequestService(user, req.params.userId as string)
  return { msg: "Follow request accepted" }
}))

router.delete(routes.followRequest, auth, validation(validators.userIdParams), successRes(async (req) => {
  const { user } = req as IRequest
  await userServices.rejectFollowRequestService(user, req.params.userId as string)
  return { msg: "Follow request rejected" }
}))

router.post(routes.follow, auth, validation(validators.userIdParams), successRes(async (req) => {
  const { user } = req as IRequest
  const { msg, requested } = await userServices.followService(user, req.params.userId as string)
  return { msg, data: { requested } }
}))

router.delete(routes.follow, auth, validation(validators.userIdParams), successRes(async (req) => {
  const { user } = req as IRequest
  await userServices.unfollowService(user, req.params.userId as string)
  return { msg: "Unfollowed" }
}))

router.get(routes.followers, auth, validation(validators.userIdParams), successRes(async (req) => {
  const { user } = req as IRequest
  return { data: await userServices.getConnectionsService(user, req.params.userId as string, "followers") }
}))

router.get(routes.following, auth, validation(validators.userIdParams), successRes(async (req) => {
  const { user } = req as IRequest
  return { data: await userServices.getConnectionsService(user, req.params.userId as string, "following") }
}))

router.get(routes.userProfile, auth, validation(validators.userIdParams), successRes(async (req) => {
  const { user } = req as IRequest
  return { data: await userServices.getUserProfileService(user, req.params.userId as string) }
}))

export default router
