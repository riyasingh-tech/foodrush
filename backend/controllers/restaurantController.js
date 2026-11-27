import Restaurant from '../models/Restaurant.js';
import MenuItem from '../models/MenuItem.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../middleware/error.js';

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const ownRestaurant = async (user) => {
  const r = await Restaurant.findOne({ owner: user._id });
  if (!r) throw new ApiError(404, 'Create your restaurant first');
  return r;
};

// Public: search + pagination
export const listRestaurants = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = 9;
  const filter = { isActive: true };
  const q = (req.query.q || '').trim();
  if (q) filter.$or = [{ name: new RegExp(escapeRegex(q), 'i') }, { cuisine: new RegExp(escapeRegex(q), 'i') }];
  if (req.query.cuisine) filter.cuisine = new RegExp(`^${escapeRegex(req.query.cuisine)}$`, 'i');
  if (req.query.veg === '1') filter.isVeg = true;
  if (req.query.rating === '1') filter.ratingCount = { $gt: 0 }, filter.ratingAvg = { $gte: 4 };
  if (req.query.fast === '1') filter.deliveryTime = { $lte: 30 };
  if (req.query.budget === '1') filter.costForTwo = { $lte: 300 };
  const [restaurants, total] = await Promise.all([
    Restaurant.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Restaurant.countDocuments(filter),
  ]);
  res.json({ restaurants, page, pages: Math.max(1, Math.ceil(total / limit)), total });
});

export const getRestaurant = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findOne({ _id: req.params.id, isActive: true });
  if (!restaurant) throw new ApiError(404, 'Restaurant not found');
  const menu = await MenuItem.find({ restaurant: restaurant._id, isAvailable: true }).sort({ category: 1, name: 1 });
  res.json({ restaurant, menu });
});

// Owner
export const createRestaurant = asyncHandler(async (req, res) => {
  if (await Restaurant.exists({ owner: req.user._id })) throw new ApiError(400, 'You already have a restaurant');
  const { name, cuisine, description, address, image, isVeg, deliveryTime, costForTwo } = req.body;
  const restaurant = await Restaurant.create({ owner: req.user._id, name, cuisine, description, address, image, isVeg, deliveryTime, costForTwo });
  res.status(201).json({ restaurant });
});

export const myRestaurant = asyncHandler(async (req, res) => {
  const restaurant = await ownRestaurant(req.user);
  const menu = await MenuItem.find({ restaurant: restaurant._id }).sort({ category: 1, name: 1 });
  res.json({ restaurant, menu });
});

export const addMenuItem = asyncHandler(async (req, res) => {
  const r = await ownRestaurant(req.user);
  const { name, description, price, category, image, isVeg } = req.body;
  const item = await MenuItem.create({ restaurant: r._id, name, description, price, category, image, isVeg });
  res.status(201).json({ item });
});

export const updateMenuItem = asyncHandler(async (req, res) => {
  const r = await ownRestaurant(req.user);
  const item = await MenuItem.findOne({ _id: req.params.itemId, restaurant: r._id });
  if (!item) throw new ApiError(404, 'Dish not found');
  ['name', 'description', 'price', 'category', 'image', 'isAvailable', 'isVeg'].forEach((k) => {
    if (req.body[k] !== undefined) item[k] = req.body[k];
  });
  await item.save();
  res.json({ item });
});

export const deleteMenuItem = asyncHandler(async (req, res) => {
  const r = await ownRestaurant(req.user);
  const item = await MenuItem.findOneAndDelete({ _id: req.params.itemId, restaurant: r._id });
  if (!item) throw new ApiError(404, 'Dish not found');
  res.json({ message: 'Dish deleted' });
});

// Admin
export const adminList = asyncHandler(async (req, res) => {
  const restaurants = await Restaurant.find().populate('owner', 'name email').sort({ createdAt: -1 });
  res.json({ restaurants });
});

export const toggleActive = asyncHandler(async (req, res) => {
  const r = await Restaurant.findById(req.params.id);
  if (!r) throw new ApiError(404, 'Restaurant not found');
  r.isActive = !r.isActive;
  await r.save();
  res.json({ restaurant: r });
});

export const removeRestaurant = asyncHandler(async (req, res) => {
  const r = await Restaurant.findByIdAndDelete(req.params.id);
  if (!r) throw new ApiError(404, 'Restaurant not found');
  await MenuItem.deleteMany({ restaurant: r._id });
  res.json({ message: 'Restaurant removed' });
});

export const listCuisines = asyncHandler(async (req, res) => {
  const cuisines = await Restaurant.distinct('cuisine', { isActive: true });
  res.json({ cuisines: cuisines.sort() });
});
