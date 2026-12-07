import { Types } from "mongoose"
import { BaseRepo } from "./base.repo"
import { commentModel } from "../models/comment.model"
import { IComment } from "../../modules/comment/comment.types"

export class CommentRepo extends BaseRepo<IComment> {
  constructor() {
    super(commentModel)
  }

  deleteByPost(postId: string | Types.ObjectId) {
    return this.model.deleteMany({ post: postId })
  }
}
