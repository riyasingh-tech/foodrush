import Order from '../models/Order.js';
import Restaurant from '../models/Restaurant.js';
import MenuItem from '../models/MenuItem.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../middleware/error.js';

const NEXT = { placed: 'preparing', preparing: 'out_for_delivery', out_for_delivery: 'delivered' };

export const placeOrder = asyncHandler(async (req, res) => {
  const { restaurantId, items, address } = req.body;
  if (!Array.isArray(items) || !items.length) throw new ApiError(400, 'Your cart is empty');
  if (!address || !address.trim()) throw new ApiError(400, 'Delivery address is required');

  const restaurant = await Restaurant.findOne({ _id: restaurantId, isActive: true });
  if (!restaurant) throw new ApiError(404, 'Restaurant not found');

  // prices come from the database, never from the client
  const menu = await MenuItem.find({
    _id: { $in: items.map((i) => i.menuItemId) },
    restaurant: restaurant._id,
    isAvailable: true,
  });
  const byId = new Map(menu.map((m) => [String(m._id), m]));
  let total = 0;
  const lines = items.map((i) => {
    const m = byId.get(String(i.menuItemId));
    const qty = Math.floor(Number(i.qty));
    if (!m || !(qty >= 1 && qty <= 20)) throw new ApiError(400, 'Some items are unavailable or have an invalid quantity');
    total += m.price * qty;
    return { menuItem: m._id, name: m.name, price: m.price, qty };
  });

  const order = await Order.create({
    customer: req.user._id,
    restaurant: restaurant._id,
    items: lines,
    total: Math.round(total * 100) / 100,
    address: address.trim(),
  });

  const full = await Order.findById(order._id).populate('customer', 'name').populate('restaurant', 'name');
  req.app.get('io').to(`restaurant:${restaurant._id}`).emit('order:new', full);
  res.status(201).json({ order: full });
});

export const myOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ customer: req.user._id }).populate('restaurant', 'name').sort({ createdAt: -1 });
  res.json({ orders });
});

export const restaurantOrders = asyncHandler(async (req, res) => {
  const r = await Restaurant.findOne({ owner: req.user._id });
  if (!r) throw new ApiError(404, 'Create your restaurant first');
  const orders = await Order.find({ restaurant: r._id }).populate('customer', 'name').sort({ createdAt: -1 }).limit(100);
  res.json({ orders });
});

export const updateStatus = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate('restaurant', 'owner');
  if (!order) throw new ApiError(404, 'Order not found');
  if (String(order.restaurant.owner) !== String(req.user._id)) throw new ApiError(403, 'This is not your restaurant’s order');
  const next = NEXT[order.status];
  if (!next || req.body.status !== next) throw new ApiError(400, `Cannot move an order from ${order.status} to ${req.body.status}`);
  order.status = next;
  await order.save();
  // data is saved first, then broadcast to everyone watching this order
  req.app.get('io').to(`order:${order._id}`).emit('order:status', { orderId: order._id, status: next });
  res.json({ order: { _id: order._id, status: next } });
});

// Aggregation pipelines for the owner dashboard
export const analytics = asyncHandler(async (req, res) => {
  const r = await Restaurant.findOne({ owner: req.user._id });
  if (!r) throw new ApiError(404, 'Create your restaurant first');
  const match = { $match: { restaurant: r._id } };
  const [perDay, topDishes, summary] = await Promise.all([
    Order.aggregate([
      match,
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, orders: { $sum: 1 }, sales: { $sum: '$total' } } },
      { $sort: { _id: -1 } },
      { $limit: 7 },
      { $sort: { _id: 1 } },
    ]),
    Order.aggregate([
      match,
      { $unwind: '$items' },
      { $group: { _id: '$items.name', qty: { $sum: '$items.qty' } } },
      { $sort: { qty: -1 } },
      { $limit: 5 },
    ]),
    Order.aggregate([match, { $group: { _id: null, orders: { $sum: 1 }, sales: { $sum: '$total' } } }]),
  ]);
  res.json({ perDay, topDishes, summary: summary[0] || { orders: 0, sales: 0 } });
});

// Customer rates a delivered order; restaurant average is recomputed with an aggregation
export const rateOrder = asyncHandler(async (req, res) => {
  const rating = Number(req.body.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new ApiError(400, 'Rating must be a whole number from 1 to 5');
  const order = await Order.findOne({ _id: req.params.id, customer: req.user._id });
  if (!order) throw new ApiError(404, 'Order not found');
  if (order.status !== 'delivered') throw new ApiError(400, 'You can rate an order only after it is delivered');
  if (order.rating) throw new ApiError(400, 'You have already rated this order');
  order.rating = rating;
  await order.save();
  const [agg] = await Order.aggregate([
    { $match: { restaurant: order.restaurant, rating: { $exists: true } } },
    { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  await Restaurant.findByIdAndUpdate(order.restaurant, { ratingAvg: Math.round(agg.avg * 10) / 10, ratingCount: agg.count });
  res.json({ order: { _id: order._id, rating } });
});
