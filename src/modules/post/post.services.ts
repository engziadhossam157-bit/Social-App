import { HydratedDocument } from "mongoose"
import { CommentRepo } from "../../DB/repo/comment.repo"
import { PostRepo } from "../../DB/repo/post.repo"
import { ForbiddenException, NotFoundException } from "../../utils/errorHandling/error.class"
import { IUser } from "../user/user.types"
import { CreatePostDTO, PostPaginationDTO, UpdatePostDTO } from "./post.types"

type UserDoc = HydratedDocument<IUser>

class PostService {
  postRepo = new PostRepo()
  commentRepo = new CommentRepo()

  constructor() { }

  async createPostService(user: UserDoc, data: CreatePostDTO) {
    return this.postRepo.create({ ...data, author: user._id })
  }

  async getMyPostsService(user: UserDoc, { page, limit }: PostPaginationDTO) {
    return this.postRepo.paginate({
      filter: { author: user._id },
      sort: { createdAt: -1 },
      page,
      limit,
    })
  }

  async getPostService(postId: string) {
    const post = await this.postRepo.findById(postId)
    if (!post) throw new NotFoundException({ message: "Post not found" })
    return post
  }

  async updatePostService(user: UserDoc, postId: string, data: UpdatePostDTO) {
    const post = await this.getPostService(postId)
    if (!post.author.equals(user._id)) {
      throw new ForbiddenException({ message: "You can only update your own post" })
    }

    post.set(data)
    await post.save()

    return post
  }

  async deletePostService(user: UserDoc, postId: string) {
    const post = await this.getPostService(postId)
    if (!post.author.equals(user._id)) {
      throw new ForbiddenException({ message: "You can only delete your own post" })
    }

    await post.deleteOne()
    await this.commentRepo.deleteByPost(post._id)
  }
}

export default new PostService()
