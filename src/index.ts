import express from "express"
import cors from "cors"
import envConfig from "./config/env.config"
import { connectDB } from "./DB/db.connection"
import { connectRedis } from "./DB/redis.connection"
import userRouter, { routes as userRoutes } from "./modules/user/user.controller"
import postRouter, { routes as postRoutes } from "./modules/post/post.controller"
import { globalErrorHandler } from "./utils/errorHandling/global.error.handler"

const bootstrap = async () => {
  const app = express()

  app.use(cors({ origin: envConfig.app.CORS_WHITELISTED_ORIGINS }))
  app.use(express.json())

  app.get("/", (req, res) => {
    res.json({ msg: "Hello You are in the Social App API" })
  })

  app.use(userRoutes.base, userRouter)
  app.use(postRoutes.base, postRouter)

  app.use((req, res) => {
    res.status(404).json({ msg: "Route not found", status: 404 })
  })

  app.use(globalErrorHandler)

  await connectDB()
  await connectRedis()

  app.listen(envConfig.app.port, () => {
    console.log(`Server is running on port ${envConfig.app.port}`)
  })
}

bootstrap().catch((error) => {
  console.error("Failed to start the server", error)
  process.exit(1)
})
