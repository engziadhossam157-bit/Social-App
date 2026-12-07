import { redisClient } from "../DB/redis.connection"

export const userSessionJwtIdKey = ({ userId, jti }: { userId: string; jti: string }) => {
  return `user:${userId}:session:${jti}`
}

export const userSessionsPattern = (userId: string) => {
  return `user:${userId}:session:*`
}

export const setWithExpiry = ({ key, value, ttl }: { key: string; value: string; ttl: number }) => {
  return redisClient.set(key, value, { EX: ttl })
}

export const get = (key: string) => {
  return redisClient.get(key)
}

export const exists = async (key: string) => {
  return (await redisClient.exists(key)) === 1
}

export const del = (keys: string | string[]) => {
  return redisClient.del(keys)
}

export const ttl = (key: string) => {
  return redisClient.ttl(key)
}

export const incrWithExpiry = async ({ key, ttl }: { key: string; ttl: number }) => {
  const count = await redisClient.incr(key)
  if (count === 1) await redisClient.expire(key, ttl)
  return count
}

export const deleteByPattern = async (pattern: string) => {
  let deleted = 0
  for await (const keys of redisClient.scanIterator({ MATCH: pattern, COUNT: 100 })) {
    if (keys.length) deleted += await redisClient.del(keys)
  }
  return deleted
}
