import { IErrorOptions } from "./error.types"

export class AppError extends Error {
  statusCode: number
  data?: unknown

  constructor({ message = "Something went wrong", statusCode = 500, data }: IErrorOptions = {}) {
    super(message)
    this.statusCode = statusCode
    this.data = data
  }
}

export class BadRequestException extends AppError {
  constructor(options: IErrorOptions = {}) {
    super({ message: "Bad request", statusCode: 400, ...options })
  }
}

export class UnAuthorizedException extends AppError {
  constructor(options: IErrorOptions = {}) {
    super({ message: "Unauthorized", statusCode: 401, ...options })
  }
}

export class ForbiddenException extends AppError {
  constructor(options: IErrorOptions = {}) {
    super({ message: "Forbidden", statusCode: 403, ...options })
  }
}

export class NotFoundException extends AppError {
  constructor(options: IErrorOptions = {}) {
    super({ message: "Not found", statusCode: 404, ...options })
  }
}

export class ConflictException extends AppError {
  constructor(options: IErrorOptions = {}) {
    super({ message: "Conflict", statusCode: 409, ...options })
  }
}

export class TooManyRequestsException extends AppError {
  constructor(options: IErrorOptions = {}) {
    super({ message: "Too many requests", statusCode: 429, ...options })
  }
}
