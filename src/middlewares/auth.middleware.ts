import { NextFunction, Request, Response } from "express"
import jwt, { JwtPayload } from "jsonwebtoken"
import { HydratedDocument } from "mongoose"
import envConfig from "../config/env.config"
import { UserRepo } from "../DB/repo/user.repo"
import { IUser } from "../modules/user/user.types"
import { ForbiddenException, UnAuthorizedException } from "../utils/errorHandling/error.class"
import { exists, userSessionJwtIdKey } from "../utils/redis.services"

const { ACCESS_TOKEN_SECRET, REFRESH_TOKEN_SECRET } = envConfig.jwt

const userRepo = new UserRepo()

export enum TokenEnum {
  access,
  refresh,
}

declare module "express-serve-static-core" {
  interface Request {
    user?: HydratedDocument<IUser>
    jti?: string
  }
}

export const decodeToken = async ({ authorization, tokenType = TokenEnum.access }: { authorization?: string; tokenType?: TokenEnum }) => {
  if (!authorization || !authorization.startsWith("Bearer ")) {
    throw new UnAuthorizedException()
  }

  const token = authorization.split(" ")[1]

  if (!token) {
    throw new UnAuthorizedException()
  }

  let payload: JwtPayload
  try {
    payload = jwt.verify(token, tokenType == TokenEnum.access ? ACCESS_TOKEN_SECRET : REFRESH_TOKEN_SECRET) as JwtPayload
  } catch {
    throw new UnAuthorizedException({ message: "Invalid or expired token" })
  }

  if (!payload._id || !payload.jti) {
    throw new UnAuthorizedException({ message: "Invalid token payload" })
  }

  return { userId: payload._id as string, jti: payload.jti }
}

export const checkSession = async ({ userId, jti }: { userId: string; jti: string }) => {
  if (!(await exists(userSessionJwtIdKey({ userId, jti })))) {
    throw new UnAuthorizedException({ message: "Session expired, please log in again" })
  }

  const user = await userRepo.findById(userId)
  if (!user) throw new UnAuthorizedException({ message: "User not found" })
  if (user.blockedAt) throw new ForbiddenException({ message: "This account is blocked" })

  return user
}

export const auth = async (req: Request, res: Response, next: NextFunction) => {
  const { userId, jti } = await decodeToken({ authorization: req.headers.authorization })

  req.user = await checkSession({ userId, jti })
  req.jti = jti

  next()
}
