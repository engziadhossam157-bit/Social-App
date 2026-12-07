import { randomUUID } from "node:crypto"
import jwt from "jsonwebtoken"
import envConfig from "../../config/env.config"
import { setWithExpiry, userSessionJwtIdKey } from "../redis.services"

const { ACCESS_TOKEN_SECRET, ACCESS_TOKEN_EXPIRES_IN, REFRESH_TOKEN_SECRET, REFRESH_TOKEN_EXPIRES_IN } = envConfig.jwt

export const createSession = async (userId: string) => {
  const jti = randomUUID()

  const access_token = jwt.sign({ _id: userId }, ACCESS_TOKEN_SECRET, { expiresIn: ACCESS_TOKEN_EXPIRES_IN, jwtid: jti })
  const refresh_token = jwt.sign({ _id: userId }, REFRESH_TOKEN_SECRET, { expiresIn: REFRESH_TOKEN_EXPIRES_IN, jwtid: jti })

  await setWithExpiry({ key: userSessionJwtIdKey({ userId, jti }), value: "1", ttl: REFRESH_TOKEN_EXPIRES_IN })

  return { access_token, refresh_token }
}
