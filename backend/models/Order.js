import mongoose from 'mongoose';

export const STATUSES = ['placed', 'preparing', 'out_for_delivery', 'delivered'];

const orderSchema = new mongoose.Schema(
  {
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    restaurant: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true },
    items: [
      {
        menuItem: { type: mongoose.Schema.Types.ObjectId, ref: 'MenuItem', required: true },
        name: String, 
        price: Number,
        qty: { type: Number, min: 1, max: 20 },
      },
    ],
    total: { type: Number, required: true },
    address: { type: String, required: [true, 'Delivery address is required'], trim: true },
    paymentMethod: { type: String, default: 'COD' },
    status: { type: String, enum: STATUSES, default: 'placed' },
    rating: { type: Number, min: 1, max: 5 }, // given by the customer after delivery
  },
  { timestamps: true }
);

orderSchema.index({ restaurant: 1, createdAt: -1 }); // owner order list + analytics
orderSchema.index({ customer: 1, createdAt: -1 }); // customer order history

export default mongoose.model('Order', orderSchema);
