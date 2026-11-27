import mongoose from 'mongoose';

const menuItemSchema = new mongoose.Schema(
  {
    restaurant: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true, index: true },
    name: { type: String, required: [true, 'Dish name is required'], trim: true, maxlength: 80 },
    description: { type: String, trim: true, maxlength: 200 },
    price: { type: Number, required: [true, 'Price is required'], min: [1, 'Price must be at least 1'] },
    category: { type: String, trim: true, default: 'Mains' },
    image: { type: String, trim: true },
    isAvailable: { type: Boolean, default: true },
    isVeg: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('MenuItem', menuItemSchema);
