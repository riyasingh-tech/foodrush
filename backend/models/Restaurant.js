import mongoose from 'mongoose';

const restaurantSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true }, // one restaurant per owner
    name: { type: String, required: [true, 'Restaurant name is required'], trim: true, maxlength: 80 },
    cuisine: { type: String, required: [true, 'Cuisine is required'], trim: true },
    description: { type: String, trim: true, maxlength: 300 },
    address: { type: String, required: [true, 'Address is required'], trim: true },
    image: { type: String, trim: true },
    isActive: { type: Boolean, default: true },
    isVeg: { type: Boolean, default: false }, // pure-veg kitchen
    deliveryTime: { type: Number, default: 30, min: [10, 'Delivery time must be 10-90 minutes'], max: [90, 'Delivery time must be 10-90 minutes'] },
    costForTwo: { type: Number, default: 300, min: [50, 'Cost for two must be at least 50'] },
    ratingAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model('Restaurant', restaurantSchema);
