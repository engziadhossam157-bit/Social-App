import { model, models, Model, Schema } from "mongoose"
import { IComment } from "../../modules/comment/comment.types"

const commentSchema = new Schema<IComment>({
  content: { type: String, required: true, trim: true, maxlength: 1000 },
  author: { type: Schema.Types.ObjectId, ref: "User", required: true },
  post: { type: Schema.Types.ObjectId, ref: "Post", required: true },
}, {
  timestamps: true,
  strict: true,
  strictQuery: true,
  toJSON: {
    virtuals: true,
    getters: true,
    transform(doc, ret) {
      delete (ret as Partial<IComment> & { id?: string }).id
      return ret
    },
  },
  toObject: {
    virtuals: true,
    getters: true,
  },
})

commentSchema.index({ post: 1, createdAt: -1 })

export const commentModel = (models.Comment as Model<IComment>) || model<IComment>("Comment", commentSchema)
