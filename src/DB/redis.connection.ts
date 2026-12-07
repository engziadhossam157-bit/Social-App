import { createClient } from "redis"
import envConfig from "../config/env.config"

export const redisClient = createClient({ url: envConfig.redis.URL })

let isDown = false
redisClient.on("error", (error: Error & { code?: string }) => {
  if (isDown) return
  isDown = true
  console.error(`Redis connection error: ${error.message || error.code} (retrying)`)
})
redisClient.on("ready", () => {
  isDown = false
})

export const connectRedis = async () => {
  await redisClient.connect()
  console.log("Redis connected successfully")
}
