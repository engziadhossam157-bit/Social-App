import { Router } from "express"
import postServices from "./post.services"
import * as validators from "./post.validation"
import commentRouter from "../comment/comment.controller"
import { auth } from "../../middlewares/auth.middleware"
import { validation } from "../../middlewares/validation.middleware"
import { successRes } from "../../utils/success.res"
import { IRequest } from "../../utils/errorHandling/types"
import { PostPaginationDTO } from "./post.types"

export const routes = {
  base: "/posts",
  posts: "/",
  myPosts: "/my-posts",
  post: "/:postId",
  comments: "/:postId/comments",
}

const router = Router()

router.use(routes.comments, commentRouter)

router.get("/", (req, res) => {
  res.json({ msg: "post module" })
})

router.post(routes.posts, auth, validation(validators.createPost), successRes(async (req) => {
  const { user } = req as IRequest
  return { data: await postServices.createPostService(user, req.body), msg: "Post created", status: 201 }
}))

router.get(routes.myPosts, auth, validation(validators.postPagination), successRes(async (req) => {
  const { user } = req as IRequest
  return { data: await postServices.getMyPostsService(user, req.query as unknown as PostPaginationDTO) }
}))

router.get(routes.post, auth, validation(validators.postIdParams), successRes(async (req) => {
  return { data: await postServices.getPostService(req.params.postId as string) }
}))

router.patch(routes.post, auth, validation(validators.updatePost), successRes(async (req) => {
  const { user } = req as IRequest
  return { data: await postServices.updatePostService(user, req.params.postId as string, req.body), msg: "Post updated" }
}))

router.delete(routes.post, auth, validation(validators.postIdParams), successRes(async (req) => {
  const { user } = req as IRequest
  await postServices.deletePostService(user, req.params.postId as string)
  return { msg: "Post deleted" }
}))

export default router
