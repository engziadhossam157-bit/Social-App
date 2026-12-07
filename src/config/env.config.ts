import dotenv from 'dotenv'

dotenv.config({
  path: [`.${process.env.NODE_ENV}.env`, '.env'],
  quiet: true,
})

const envConfig = {
  app: {
    port: Number(process.env.PORT || 3000),
    env: process.env.NODE_ENV ?? 'dev',
    CORS_WHITELISTED_ORIGINS: (process.env.CORS_WHITELISTED_ORIGINS ?? '').split(',').map((origin) => origin.trim()).filter(Boolean),
  },
  database: {
    MONGO_URI: process.env.MONGO_URI || 'mongodb://localhost:27017/social_app_c45',
  },
  encryption: {
    ENCRYPTION_KEY: process.env.ENC_KEY ?? '',
    IV_LENGTH: Number(process.env.ENC_IV_LENGTH || 16),
  },
  jwt: {
    ACCESS_TOKEN_SECRET: process.env.ACCESS_TOKEN_SECRET ?? '',
    ACCESS_TOKEN_EXPIRES_IN: Number(process.env.ACCESS_TOKEN_EXPIRES_IN || 15 * 60),
    REFRESH_TOKEN_SECRET: process.env.REFRESH_TOKEN_SECRET ?? '',
    REFRESH_TOKEN_EXPIRES_IN: Number(process.env.REFRESH_TOKEN_EXPIRES_IN || 7 * 24 * 60 * 60),
  },
  redis: {
    URL: process.env.REDIS_URL || 'redis://localhost:6379',
  },
  email: {
    SERVICE: process.env.EMAIL_SERVICE ?? 'Gmail',
    USER: process.env.EMAIL_USER ?? '',
    PASS: process.env.EMAIL_PASS ?? '',
  },
  google: {
    CLIENT_ID: process.env.GCP_CLIENT_ID ?? '',
  },
}

export default envConfig
