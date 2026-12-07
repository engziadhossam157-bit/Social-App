import bcrypt from "bcrypt"

export const hash = (plainText: string, saltRounds = 10) => {
  return bcrypt.hash(plainText, saltRounds)
}

export const compareHash = (plainText: string, hashed: string) => {
  return bcrypt.compare(plainText, hashed)
}
