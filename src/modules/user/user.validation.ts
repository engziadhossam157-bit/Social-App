import { z } from "zod"
import { GenderEnum } from "./user.types"

const email = z.string().trim().toLowerCase().pipe(z.email())
const password = z.string()
  .min(8, "Password must be at least 8 characters")
  .max(64)
  .regex(/[A-Za-z]/, "Password must contain a letter")
  .regex(/\d/, "Password must contain a number")
const otp = z.string().regex(/^\d{6}$/, "Code must be 6 digits")
const fullName = z.string().trim().max(51).regex(/^\S{1,25}(\s+\S{1,25})+$/, "Full name must include first and last name")
const userName = z.string().trim().toLowerCase().regex(/^[a-z0-9_.]{3,30}$/, "User name must be 3-30 letters, numbers, _ or .")
const phone = z.string().regex(/^\+?\d{10,15}$/, "Invalid phone number")
const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id")

export const signup = z.object({
  body: z.object({
    fullName,
    userName,
    email,
    password,
    gender: z.enum(GenderEnum).optional(),
    phone: phone.optional(),
    bio: z.string().max(300).optional(),
    age: z.number().int().min(13).max(120).optional(),
  }),
})

export const login = z.object({
  body: z.object({
    identifier: z.string().trim().toLowerCase().min(3),
    password: z.string().min(1),
  }),
})

export const emailOnly = z.object({
  body: z.object({ email }),
})

export const confirmEmail = z.object({
  body: z.object({ email, otp }),
})

export const resetPassword = z.object({
  body: z.object({ email, otp, password }),
})

export const signupGmail = z.object({
  body: z.object({ idToken: z.string().min(1) }),
})

export const updateProfile = z.object({
  body: z.object({
    fullName: fullName.optional(),
    userName: userName.optional(),
    gender: z.enum(GenderEnum).optional(),
    phone: phone.optional(),
    bio: z.string().max(300).optional(),
    age: z.number().int().min(13).max(120).optional(),
  }).refine((body) => Object.keys(body).length > 0, "Send at least one field to update"),
})

export const updatePassword = z.object({
  body: z.object({
    oldPassword: z.string().min(1),
    password,
  }).refine((body) => body.oldPassword !== body.password, { message: "New password must be different", path: ["password"] }),
})

export const updateSettings = z.object({
  body: z.object({
    isPrivate: z.boolean().optional(),
    showEmail: z.boolean().optional(),
  }).refine((body) => Object.keys(body).length > 0, "Send at least one setting to update"),
})

export const userIdParams = z.object({
  params: z.object({ userId: objectId }),
})

export const search = z.object({
  query: z.object({
    q: z.string().trim().min(1).max(50),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
  }),
})

export const suggestions = z.object({
  query: z.object({
    limit: z.coerce.number().int().min(1).max(50).default(10),
  }),
})
