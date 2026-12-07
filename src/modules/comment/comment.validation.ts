import { z } from "zod"

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id")
const content = z.string().trim().min(1, "Content is required").max(1000, "Content must be 1000 characters or less")

const commentParams = z.object({ postId: objectId, commentId: objectId })

export const createComment = z.object({
  params: z.object({ postId: objectId }),
  body: z.object({
    content,
  }),
})

export const updateComment = z.object({
  params: commentParams,
  body: z.object({
    content,
  }),
})

export const commentIdParams = z.object({
  params: commentParams,
})

export const postComments = z.object({
  params: z.object({ postId: objectId }),
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
  }),
})
