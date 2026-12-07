import { z } from "zod"

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id")
const content = z.string().trim().min(1, "Content is required").max(1000, "Content must be 1000 characters or less")

export const createPost = z.object({
  body: z.object({
    content,
  }),
})

export const updatePost = z.object({
  params: z.object({ postId: objectId }),
  body: z.object({
    content: content.optional(),
  }).refine((body) => Object.keys(body).length > 0, "Send at least one field to update"),
})

export const postIdParams = z.object({
  params: z.object({ postId: objectId }),
})

export const postPagination = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
  }),
})
