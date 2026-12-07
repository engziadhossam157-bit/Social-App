import { Types } from "mongoose"
import { z } from "zod"
import * as validators from "./user.validation"

export enum GenderEnum {
  MALE = "male",
  FEMALE = "female",
}

export enum RoleEnum {
  USER = "user",
  ADMIN = "admin",
}

export enum ProviderEnum {
  SYSTEM = "system",
  GOOGLE = "google",
}

export interface IUser {
  _id: Types.ObjectId
  firstName: string
  lastName: string
  fullName?: string
  userName: string
  email: string
  password?: string
  gender?: GenderEnum
  role: RoleEnum
  phone?: string
  bio?: string
  age?: number
  isEmailVerified: boolean
  provider: ProviderEnum
  profilePicture?: string
  coverPicture?: string
  isPrivate: boolean
  showEmail: boolean
  followers: Types.ObjectId[]
  following: Types.ObjectId[]
  followRequests: Types.ObjectId[]
  blockedAt?: Date
  createdAt?: Date
  updatedAt?: Date
}

export type SignupDTO = z.infer<typeof validators.signup>["body"]
export type ConfirmEmailDTO = z.infer<typeof validators.confirmEmail>["body"]
export type EmailDTO = z.infer<typeof validators.emailOnly>["body"]
export type ResetPasswordDTO = z.infer<typeof validators.resetPassword>["body"]
export type UpdateProfileDTO = z.infer<typeof validators.updateProfile>["body"]
export type UpdatePasswordDTO = z.infer<typeof validators.updatePassword>["body"]
export type UpdateSettingsDTO = z.infer<typeof validators.updateSettings>["body"]
export type SearchDTO = z.infer<typeof validators.search>["query"]
