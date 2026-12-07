import { Model, PipelineStage, ProjectionType, QueryOptions, RootFilterQuery, UpdateQuery } from "mongoose"

export interface IPaginateOptions<T> {
  filter?: RootFilterQuery<T>
  projection?: ProjectionType<T>
  sort?: Record<string, 1 | -1>
  page?: number
  limit?: number
}

export abstract class BaseRepo<T> {

  constructor(protected readonly model: Model<T>) { }

  create(data: Partial<T>) {
    return this.model.create(data)
  }

  findOne(filter: RootFilterQuery<T>, projection?: ProjectionType<T>, options?: QueryOptions<T>) {
    return this.model.findOne(filter, projection, options)
  }

  findById(id: unknown, projection?: ProjectionType<T>, options?: QueryOptions<T>) {
    return this.model.findById(id, projection, options)
  }

  find(filter: RootFilterQuery<T>, projection?: ProjectionType<T>, options?: QueryOptions<T>) {
    return this.model.find(filter, projection, options)
  }

  updateOne(filter: RootFilterQuery<T>, update: UpdateQuery<T>) {
    return this.model.updateOne(filter, update)
  }

  updateMany(filter: RootFilterQuery<T>, update: UpdateQuery<T>) {
    return this.model.updateMany(filter, update)
  }

  aggregate<R>(pipeline: PipelineStage[]) {
    return this.model.aggregate<R>(pipeline)
  }

  async paginate({ filter = {}, projection, sort = { createdAt: -1 }, page = 1, limit = 10 }: IPaginateOptions<T>) {
    const [data, total] = await Promise.all([
      this.model.find(filter, projection).sort(sort).skip((page - 1) * limit).limit(limit),
      this.model.countDocuments(filter),
    ])

    return { data, meta: { page, limit, total, pages: Math.ceil(total / limit) } }
  }
}
