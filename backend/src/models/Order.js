// Simple: Mongoose Order model
import mongoose from 'mongoose'

const orderItemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    name: { type: String, required: true },
    price: { type: Number, required: true },
    quantity: { type: Number, required: true, min: 1 },
    imageUrl: { type: String },
  },
  { _id: false },
)

const orderSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    items: { type: [orderItemSchema], required: true },
    shipping: {
      address: { type: String, required: true },
      phone: { type: String, required: true },
    },
    total: { type: Number, required: true },
    paymentMethod: { type: String, enum: ['card', 'pay_at_delivery'], default: 'pay_at_delivery' },
    status: { type: String, default: 'pending' },
  },
  { timestamps: true },
)

export const Order = mongoose.model('Order', orderSchema)
