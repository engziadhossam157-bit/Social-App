import { BaseRepo } from "./base.repo"
import { postModel } from "../models/post.model"
import { IPost } from "../../modules/post/post.types"

export class PostRepo extends BaseRepo<IPost> {
  constructor() {
    super(postModel)
  }
}
