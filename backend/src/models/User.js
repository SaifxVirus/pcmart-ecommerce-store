// Simple: Mongoose User model
import crypto from 'crypto'
import mongoose from 'mongoose'

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, required: true, enum: ['customer', 'admin'], default: 'customer' },
    theme: { type: String, enum: ['dark', 'light'], default: 'dark' },
      specialToken: {
        type: String,
        required: true,
        unique: true,
        default: () => crypto.randomBytes(16).toString('hex'),
      },
      resetToken: { type: String },
      resetExpires: { type: Date },
  },
  { timestamps: true },
)

export const User = mongoose.model('User', userSchema)
