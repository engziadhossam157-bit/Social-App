import { model, models, Model, Schema } from "mongoose"
import { IPost } from "../../modules/post/post.types"

const postSchema = new Schema<IPost>({
  content: { type: String, required: true, trim: true, maxlength: 1000 },
  author: { type: Schema.Types.ObjectId, ref: "User", required: true },
}, {
  timestamps: true,
  strict: true,
  strictQuery: true,
  toJSON: {
    virtuals: true,
    getters: true,
    transform(doc, ret) {
      delete (ret as Partial<IPost> & { id?: string }).id
      return ret
    },
  },
  toObject: {
    virtuals: true,
    getters: true,
  },
})

postSchema.index({ author: 1, createdAt: -1 })

export const postModel = (models.Post as Model<IPost>) || model<IPost>("Post", postSchema)
