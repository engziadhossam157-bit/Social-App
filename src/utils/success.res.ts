import { NextFunction, Request, Response } from "express"

export interface ISuccessRes {
  data?: unknown
  msg?: string
  status?: number
}

export const successRes = (handler: (req: Request, res: Response, next: NextFunction) => Promise<ISuccessRes> | ISuccessRes) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    const { data = {}, msg = "Done", status = 200 } = await handler(req, res, next)

    res.status(status).json({
      data,
      msg,
      status,
    })
  }
}
