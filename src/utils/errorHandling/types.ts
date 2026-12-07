import { Request } from "express"
import { HydratedDocument } from "mongoose"
import { IUser } from "../../modules/user/user.types"

export interface IRequest extends Request {
  user: HydratedDocument<IUser>
  jti: string
}
