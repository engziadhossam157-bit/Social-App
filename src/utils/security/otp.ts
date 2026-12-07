import { randomInt } from "node:crypto"
import envConfig from "../../config/env.config"
import { compareHash, hash } from "./hash"
import { del, get, incrWithExpiry, setWithExpiry, ttl } from "../redis.services"
import { emailEvent, otpTemplate } from "../email/send.email"
import { BadRequestException, TooManyRequestsException } from "../errorHandling/error.class"

export enum OtpEnum {
  CONFIRM_EMAIL = "confirm_email",
  RESET_PASSWORD = "reset_password",
}

const OTP_TTL = 10 * 60
const RESEND_COOLDOWN = 60
const MAX_ATTEMPTS = 5

const otpSubjects = {
  [OtpEnum.CONFIRM_EMAIL]: "Confirm your email",
  [OtpEnum.RESET_PASSWORD]: "Reset your password",
}

export const otpKey = ({ email, type }: { email: string; type: OtpEnum }) => `otp:${type}:${email}`
export const resendOtpKey = ({ email, type }: { email: string; type: OtpEnum }) => `otp:${type}:${email}:resend`
export const otpAttemptsKey = ({ email, type }: { email: string; type: OtpEnum }) => `otp:${type}:${email}:attempts`

export const sendOtp = async ({ email, type }: { email: string; type: OtpEnum }) => {
  const cooldown = await ttl(resendOtpKey({ email, type }))
  if (cooldown > 0) {
    throw new TooManyRequestsException({ message: `Please wait ${cooldown} seconds before requesting a new code` })
  }

  const otp = randomInt(100000, 1000000).toString()

  await setWithExpiry({ key: otpKey({ email, type }), value: await hash(otp), ttl: OTP_TTL })
  await setWithExpiry({ key: resendOtpKey({ email, type }), value: "1", ttl: RESEND_COOLDOWN })
  await del(otpAttemptsKey({ email, type }))

  if (envConfig.app.env === "dev") console.log(`[dev] ${type} OTP for ${email}: ${otp}`)

  emailEvent.emit("sendEmail", { to: email, subject: otpSubjects[type], html: otpTemplate({ title: otpSubjects[type], otp }) })
}

export const verifyOtp = async ({ email, type, otp }: { email: string; type: OtpEnum; otp: string }) => {
  const hashedOtp = await get(otpKey({ email, type }))
  if (!hashedOtp) throw new BadRequestException({ message: "Invalid or expired code" })

  const attempts = await incrWithExpiry({ key: otpAttemptsKey({ email, type }), ttl: OTP_TTL })
  if (attempts > MAX_ATTEMPTS) {
    await del([otpKey({ email, type }), otpAttemptsKey({ email, type })])
    throw new TooManyRequestsException({ message: "Too many wrong attempts, request a new code" })
  }

  if (!(await compareHash(otp, hashedOtp))) throw new BadRequestException({ message: "Invalid or expired code" })

  await del([otpKey({ email, type }), otpAttemptsKey({ email, type })])
}
