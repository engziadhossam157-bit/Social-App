import { model, models, Model, Schema } from "mongoose"
import { GenderEnum, IUser, ProviderEnum, RoleEnum } from "../../modules/user/user.types"
import { decrypt, encrypt } from "../../utils/security/encryption"
import { hash } from "../../utils/security/hash"

const userSchema = new Schema<IUser>({
  firstName: { type: String, required: true, trim: true, maxlength: 25 },
  lastName: { type: String, required: true, trim: true, maxlength: 25 },
  userName: { type: String, required: true, unique: true, trim: true, lowercase: true, minlength: 3, maxlength: 30 },
  email: { type: String, required: true, unique: true, trim: true, lowercase: true },
  password: {
    type: String,
    required: function (this: IUser) {
      return this.provider === ProviderEnum.SYSTEM
    },
  },
  gender: { type: String, enum: Object.values(GenderEnum) },
  role: { type: String, enum: Object.values(RoleEnum), default: RoleEnum.USER },
  phone: {
    type: String,
    set: (value?: string) => (value ? encrypt(value) : value),
    get: (value?: string) => (value ? decrypt(value) : value),
  },
  bio: { type: String, maxlength: 300 },
  age: { type: Number, min: 13, max: 120 },
  isEmailVerified: { type: Boolean, default: false },
  provider: { type: String, enum: Object.values(ProviderEnum), default: ProviderEnum.SYSTEM },
  profilePicture: String,
  coverPicture: String,
  isPrivate: { type: Boolean, default: false },
  showEmail: { type: Boolean, default: false },
  followers: [{ type: Schema.Types.ObjectId, ref: "User" }],
  following: [{ type: Schema.Types.ObjectId, ref: "User" }],
  followRequests: [{ type: Schema.Types.ObjectId, ref: "User" }],
  blockedAt: Date,
}, {
  timestamps: true,
  strict: true,
  strictQuery: true,
  optimisticConcurrency: true,
  toJSON: {
    virtuals: true,
    getters: true,
    transform(doc, ret) {
      delete (ret as Partial<IUser> & { id?: string }).id
      delete ret.password
      return ret
    },
  },
  toObject: {
    virtuals: true,
    getters: true,
  },
})

userSchema.virtual("fullName")
  .get(function (this: IUser) {
    return `${this.firstName} ${this.lastName}`
  })
  .set(function (this: IUser, value: string) {
    const [firstName, ...rest] = value.trim().split(/\s+/)
    this.firstName = firstName
    this.lastName = rest.join(" ")
  })

userSchema.pre("save", async function () {
  if (this.isModified("password") && this.password) {
    this.password = await hash(this.password)
  }
})

export const userModel = (models.User as Model<IUser>) || model<IUser>("User", userSchema)
