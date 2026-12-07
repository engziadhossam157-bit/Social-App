import { ProjectionType, RootFilterQuery } from "mongoose"
import { BaseRepo } from "./base.repo"
import { IUser } from "../../modules/user/user.types"
import { userModel } from "../models/user.model"

export class UserRepo extends BaseRepo<IUser> {
  constructor() {
    super(userModel)
  }

  findByEmail(email: string, filter: RootFilterQuery<IUser> = {}, projection?: ProjectionType<IUser>) {
    return this.findOne({ ...filter, email: email.toLowerCase() }, projection)
  }
}