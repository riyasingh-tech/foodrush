import { createContext, useContext, useEffect, useState } from 'react';

const Ctx = createContext();
export const useCart = () => useContext(Ctx);
const EMPTY = { restaurant: null, items: [] };

export function CartProvider({ children }) {
  const [cart, setCart] = useState(() => JSON.parse(localStorage.getItem('cart') || 'null') || EMPTY);
  useEffect(() => localStorage.setItem('cart', JSON.stringify(cart)), [cart]);

  const add = (restaurant, item) => {
    const other = cart.restaurant && cart.restaurant._id !== restaurant._id && cart.items.length;
    if (other && !window.confirm('Your cart has dishes from another restaurant. Start a new cart?')) return;
    setCart((c) => {
      const base = c.restaurant?._id === restaurant._id ? c : { restaurant: { _id: restaurant._id, name: restaurant.name }, items: [] };
      const found = base.items.find((i) => i._id === item._id);
      const items = found
        ? base.items.map((i) => (i._id === item._id ? { ...i, qty: Math.min(20, i.qty + 1) } : i))
        : [...base.items, { _id: item._id, name: item.name, price: item.price, qty: 1 }];
      return { ...base, items };
    });
  };
  const change = (id, delta) =>
    setCart((c) => {
      const items = c.items.map((i) => (i._id === id ? { ...i, qty: Math.min(20, i.qty + delta) } : i)).filter((i) => i.qty > 0);
      return { restaurant: items.length ? c.restaurant : null, items };
    });
  const clear = () => setCart(EMPTY);

  const count = cart.items.reduce((n, i) => n + i.qty, 0);
  const total = cart.items.reduce((n, i) => n + i.qty * i.price, 0);
  return <Ctx.Provider value={{ cart, add, change, clear, count, total }}>{children}</Ctx.Provider>;
}
