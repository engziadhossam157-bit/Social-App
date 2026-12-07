import { Types } from "mongoose"
import { z } from "zod"
import * as validators from "./post.validation"

export interface IPost {
  _id: Types.ObjectId
  content: string
  author: Types.ObjectId
  createdAt?: Date
  updatedAt?: Date
}

export type CreatePostDTO = z.infer<typeof validators.createPost>["body"]
export type UpdatePostDTO = z.infer<typeof validators.updatePost>["body"]
export type PostPaginationDTO = z.infer<typeof validators.postPagination>["query"]
