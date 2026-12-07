import { Types } from "mongoose"
import { z } from "zod"
import * as validators from "./comment.validation"

export interface IComment {
  _id: Types.ObjectId
  content: string
  author: Types.ObjectId
  post: Types.ObjectId
  createdAt?: Date
  updatedAt?: Date
}

export type CreateCommentDTO = z.infer<typeof validators.createComment>["body"]
export type UpdateCommentDTO = z.infer<typeof validators.updateComment>["body"]
export type CommentPaginationDTO = z.infer<typeof validators.postComments>["query"]
