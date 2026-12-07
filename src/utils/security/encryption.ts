import crypto from "node:crypto"
import envConfig from "../../config/env.config"

const ENCRYPTION_KEY = Buffer.from(envConfig.encryption.ENCRYPTION_KEY, "hex")
const IV_LENGTH = envConfig.encryption.IV_LENGTH

export const encrypt = (plainText: string): string => {
  const iv = crypto.randomBytes(IV_LENGTH)
  const cipher = crypto.createCipheriv("aes-256-cbc", ENCRYPTION_KEY, iv)

  let cipherText = cipher.update(plainText, "utf-8", "hex")
  cipherText += cipher.final("hex")

  return `${iv.toString("hex")}:${cipherText}`
}

export const decrypt = (fullCipher: string): string => {
  const [iv, cipherText] = fullCipher.split(":")
  const decipher = crypto.createDecipheriv("aes-256-cbc", ENCRYPTION_KEY, Buffer.from(iv, "hex"))

  let plainText = decipher.update(cipherText, "hex", "utf-8")
  plainText += decipher.final("utf-8")

  return plainText
}
