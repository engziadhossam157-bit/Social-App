import { Router } from "express"
import commentServices from "./comment.services"
import * as validators from "./comment.validation"
import { auth } from "../../middlewares/auth.middleware"
import { validation } from "../../middlewares/validation.middleware"
import { successRes } from "../../utils/success.res"
import { IRequest } from "../../utils/errorHandling/types"
import { CommentPaginationDTO } from "./comment.types"

export const routes = {
  comments: "/",
  comment: "/:commentId",
}

const router = Router({ mergeParams: true })

router.post(routes.comments, auth, validation(validators.createComment), successRes(async (req) => {
  const { user } = req as IRequest
  const { postId } = req.params
  return { data: await commentServices.createCommentService(user, postId as string, req.body), msg: "Comment created", status: 201 }
}))

router.get(routes.comments, auth, validation(validators.postComments), successRes(async (req) => {
  const { postId } = req.params
  return { data: await commentServices.getCommentsService(postId as string, req.query as unknown as CommentPaginationDTO) }
}))

router.get(routes.comment, auth, validation(validators.commentIdParams), successRes(async (req) => {
  const { postId, commentId } = req.params
  return { data: await commentServices.getCommentService(postId as string, commentId as string) }
}))

router.patch(routes.comment, auth, validation(validators.updateComment), successRes(async (req) => {
  const { user } = req as IRequest
  const { postId, commentId } = req.params
  return { data: await commentServices.updateCommentService(user, postId as string, commentId as string, req.body), msg: "Comment updated" }
}))

router.delete(routes.comment, auth, validation(validators.commentIdParams), successRes(async (req) => {
  const { user } = req as IRequest
  const { postId, commentId } = req.params
  await commentServices.deleteCommentService(user, postId as string, commentId as string)
  return { msg: "Comment deleted" }
}))

export default router
