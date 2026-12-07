import mongoose from "mongoose"
import envConfig from "../config/env.config"

export const connectDB = async () => {
  await mongoose.connect(envConfig.database.MONGO_URI)
  console.log("DataBase connected successfully")
}
