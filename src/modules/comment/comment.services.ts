import { HydratedDocument } from "mongoose"
import { CommentRepo } from "../../DB/repo/comment.repo"
import { PostRepo } from "../../DB/repo/post.repo"
import { ForbiddenException, NotFoundException } from "../../utils/errorHandling/error.class"
import { IUser } from "../user/user.types"
import { CommentPaginationDTO, CreateCommentDTO, UpdateCommentDTO } from "./comment.types"

type UserDoc = HydratedDocument<IUser>

class CommentService {
  commentRepo = new CommentRepo()
  postRepo = new PostRepo()

  constructor() { }

  private async findPost(postId: string) {
    const post = await this.postRepo.findById(postId)
    if (!post) throw new NotFoundException({ message: "Post not found" })
    return post
  }

  private async findComment(postId: string, commentId: string) {
    const comment = await this.commentRepo.findOne({ _id: commentId, post: postId })
    if (!comment) throw new NotFoundException({ message: "Comment not found" })
    return comment
  }

  async createCommentService(user: UserDoc, postId: string, data: CreateCommentDTO) {
    const post = await this.findPost(postId)

    return this.commentRepo.create({ ...data, post: post._id, author: user._id })
  }

  async getCommentsService(postId: string, { page, limit }: CommentPaginationDTO) {
    await this.findPost(postId)

    return this.commentRepo.paginate({
      filter: { post: postId },
      sort: { createdAt: -1 },
      page,
      limit,
    })
  }

  async getCommentService(postId: string, commentId: string) {
    return this.findComment(postId, commentId)
  }

  async updateCommentService(user: UserDoc, postId: string, commentId: string, { content }: UpdateCommentDTO) {
    const comment = await this.findComment(postId, commentId)
    if (!comment.author.equals(user._id)) {
      throw new ForbiddenException({ message: "You can only update your own comment" })
    }

    comment.content = content
    await comment.save()

    return comment
  }

  async deleteCommentService(user: UserDoc, postId: string, commentId: string) {
    const comment = await this.findComment(postId, commentId)
    const post = await this.findPost(postId)

    const isCommentOwner = comment.author.equals(user._id)
    const isPostOwner = post.author.equals(user._id)

    if (!isCommentOwner && !isPostOwner) {
      throw new ForbiddenException({ message: "Only the comment owner or the post owner can delete this comment" })
    }

    await comment.deleteOne()
  }
}

export default new CommentService()
