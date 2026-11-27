import 'dotenv/config';
import mongoose from 'mongoose';
import User from './models/User.js';
import Restaurant from './models/Restaurant.js';
import MenuItem from './models/MenuItem.js';
import Order from './models/Order.js';

await mongoose.connect(process.env.MONGO_URI);
await Promise.all([User.deleteMany(), Restaurant.deleteMany(), MenuItem.deleteMany(), Order.deleteMany()]);

await User.create({ name: 'Admin', email: 'admin@foodrush.dev', password: 'password123', role: 'admin' });
await User.create({ name: 'Riya Customer', email: 'customer@foodrush.dev', password: 'password123', role: 'customer' });

// [name, cuisine, address, deliveryTime, costForTwo, isVeg, ratingAvg, ratingCount, dishes[name, price, category, isVeg]]
const data = [
  ['Spice Route Kitchen', 'North Indian', 'Mandoli Road, Delhi', 30, 450, false, 4.3, 120,
    [['Paneer Butter Masala', 240, 'Mains', true], ['Butter Chicken', 290, 'Mains', false], ['Dal Tadka', 160, 'Mains', true], ['Butter Naan', 45, 'Breads', true]]],
  ['Dosa Junction', 'South Indian', 'Vivek Vihar, Delhi', 25, 250, true, 4.5, 210,
    [['Masala Dosa', 110, 'Dosa', true], ['Idli Sambar (3 pcs)', 80, 'Breakfast', true], ['Medu Vada', 70, 'Breakfast', true], ['Filter Coffee', 40, 'Drinks', true]]],
  ['Slice of Napoli', 'Pizza', 'Karkardooma, Delhi', 35, 500, false, 4.1, 86,
    [['Margherita Pizza', 249, 'Pizza', true], ['Pepperoni Pizza', 329, 'Pizza', false], ['Garlic Bread', 129, 'Sides', true], ['Pasta Alfredo', 219, 'Pasta', true]]],
  ['Burger Barn', 'Burgers', 'Shahdara, Delhi', 20, 300, false, 4.0, 64,
    [['Aloo Tikki Burger', 99, 'Burgers', true], ['Chicken Zinger', 169, 'Burgers', false], ['French Fries', 89, 'Sides', true], ['Cold Coffee', 99, 'Drinks', true]]],
  ['Dragon Bowl', 'Chinese', 'Dilshad Garden, Delhi', 40, 400, false, 3.9, 52,
    [['Veg Hakka Noodles', 149, 'Noodles', true], ['Chilli Chicken', 239, 'Starters', false], ['Veg Manchurian', 169, 'Starters', true], ['Fried Rice', 159, 'Rice', true]]],
  ['Sweet Tooth Bakery', 'Desserts', 'Anand Vihar, Delhi', 30, 200, true, 4.6, 95,
    [['Chocolate Brownie', 90, 'Bakes', true], ['Gulab Jamun (2 pcs)', 70, 'Indian', true], ['Red Velvet Slice', 140, 'Cakes', true], ['Rasmalai (2 pcs)', 110, 'Indian', true]]],
];

const images = {
  'Spice Route Kitchen': '/images/spice-route-kitchen.jpg',
  'Dosa Junction': '/images/dosa-junction.jpg',
  'Slice of Napoli': '/images/slice-of-napoli.jpg',
  'Burger Barn': '/images/burger-barn.jpg',
  'Dragon Bowl': '/images/dragon-bowl.jpg',
  'Sweet Tooth Bakery': '/images/sweet-tooth-bakery.jpg',
};

for (let i = 0; i < data.length; i++) {
  const [name, cuisine, address, deliveryTime, costForTwo, isVeg, ratingAvg, ratingCount, dishes] = data[i];
  const owner = await User.create({ name: `${name} Owner`, email: i === 0 ? 'owner@foodrush.dev' : `owner${i + 1}@foodrush.dev`, password: 'password123', role: 'owner' });
  const r = await Restaurant.create({ owner: owner._id, name, cuisine, address, deliveryTime, costForTwo, isVeg, ratingAvg, ratingCount, image: images[name], description: `${cuisine} favourites, made fresh to order.` });
  await MenuItem.insertMany(dishes.map(([n, price, category, veg]) => ({ restaurant: r._id, name: n, price, category, isVeg: veg })));
}
console.log('Seeded 6 restaurants. Demo ratings are sample data. Logins (password: password123): admin@, customer@, owner@ (owner2@ ... owner6@) foodrush.dev');
await mongoose.disconnect();
