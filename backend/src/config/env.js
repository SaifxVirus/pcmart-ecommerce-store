// Simple: Environment configuration loader and defaults
import dotenv from 'dotenv'

dotenv.config()

export const env = {
  PORT: process.env.PORT || 5000,
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://localhost:27017/pcmart',
  DATABASE_URL:
    process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/pcmart?schema=public',
  JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET || 'dev_access_secret_change_me',
  EMAIL_HOST: process.env.EMAIL_HOST || 'mailhog',
  EMAIL_PORT: process.env.EMAIL_PORT || '1025',
  EMAIL_USER: process.env.EMAIL_USER || '',
  EMAIL_PASS: process.env.EMAIL_PASS || '',
  EMAIL_FROM: process.env.EMAIL_FROM || 'no-reply@pcmart.local',
  EMAIL_SERVICE: process.env.EMAIL_SERVICE || '',
  EMAIL_SECURE: process.env.EMAIL_SECURE || 'false',
  EMAIL_IGNORE_TLS: process.env.EMAIL_IGNORE_TLS || 'true',
}
