import { NextFunction, Request, Response } from "express"
import { z } from "zod"
import { BadRequestException } from "../utils/errorHandling/error.class"

export const validation = (schema: z.ZodType) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    const result = await schema.safeParseAsync({ body: req.body ?? {}, query: req.query, params: req.params })

    if (!result.success) {
      throw new BadRequestException({
        message: "Validation error",
        data: result.error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })),
      })
    }

    const { body, query, params } = result.data as { body?: object; query?: object; params?: Record<string, string> }
    if (body) req.body = body
    if (query) Object.defineProperty(req, "query", { value: query, writable: true, configurable: true })
    if (params) req.params = params

    next()
  }
}
