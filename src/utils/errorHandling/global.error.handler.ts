import { NextFunction, Request, Response } from "express"
import { AppError } from "./error.class"

export const globalErrorHandler = (err: Error, req: Request, res: Response, next: NextFunction) => {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ msg: err.message, status: err.statusCode, data: err.data })
  }

  if (err.name === "ValidationError") {
    return res.status(400).json({ msg: err.message, status: 400 })
  }

  if ((err as { code?: number }).code === 11000) {
    const field = Object.keys((err as { keyValue?: object }).keyValue ?? {})[0] ?? "field"
    return res.status(409).json({ msg: `${field} already exists`, status: 409 })
  }

  if (err.name === "VersionError") {
    return res.status(409).json({ msg: "The document was changed by another request, try again", status: 409 })
  }

  const status = (err as { status?: number }).status
  if (status && status < 500) {
    return res.status(status).json({ msg: err.message, status })
  }

  console.error(err)
  return res.status(500).json({ msg: "Internal server error", status: 500 })
}
