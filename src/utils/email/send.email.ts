import { EventEmitter } from "node:events"
import nodemailer from "nodemailer"
import envConfig from "../../config/env.config"

export interface ISendEmail {
  to: string
  subject: string
  html: string
}

const transporter = nodemailer.createTransport({
  service: envConfig.email.SERVICE,
  auth: {
    user: envConfig.email.USER,
    pass: envConfig.email.PASS,
  },
})

export const sendEmail = ({ to, subject, html }: ISendEmail) => {
  return transporter.sendMail({ from: `"Social App" <${envConfig.email.USER}>`, to, subject, html })
}

export const emailEvent = new EventEmitter()

emailEvent.on("sendEmail", async (data: ISendEmail) => {
  try {
    await sendEmail(data)
  } catch (error) {
    console.error(`Failed to send email to ${data.to}: ${(error as Error).message}`)
  }
})

export const otpTemplate = ({ title, otp }: { title: string; otp: string }) => {
  return `<h2>${title}</h2><p>Your code is <b>${otp}</b>. It expires in 10 minutes.</p>`
}
