import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useCart } from '../context/CartContext.jsx';
import { inr, Empty } from '../components/Bits.jsx';

export default function Cart() {
  const { cart, change, clear, total } = useCart();
  const nav = useNavigate();
  const [address, setAddress] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  if (!cart.items.length) return <Empty title="Your cart is empty"><Link to="/">Browse restaurants</Link> and add something tasty.</Empty>;

  const place = async (e) => {
    e.preventDefault();
    setBusy(true); setErr('');
    try {
      await api('/orders', {
        method: 'POST',
        body: { restaurantId: cart.restaurant._id, address, items: cart.items.map((i) => ({ menuItemId: i._id, qty: i.qty })) },
      });
      clear();
      nav('/orders');
    } catch (x) { setErr(x.message); setBusy(false); }
  };

  return (
    <form className="split" onSubmit={place}>
      <div className="card pad">
        <h1>Checkout</h1>
        <p className="muted">Ordering from {cart.restaurant.name}</p>
        {cart.items.map((i) => (
          <div key={i._id} className="line">
            <span>{i.name}</span>
            <span className="qty">
              <button type="button" onClick={() => change(i._id, -1)} aria-label="Remove one">−</button>
              {i.qty}
              <button type="button" onClick={() => change(i._id, 1)} aria-label="Add one">+</button>
            </span>
            <span>{inr(i.qty * i.price)}</span>
          </div>
        ))}
        <label>Delivery address
          <textarea required rows={3} value={address} onChange={(e) => setAddress(e.target.value)} placeholder="House no., street, area" />
        </label>
      </div>
      <aside className="card side">
        <h3>Summary</h3>
        <div className="line total"><span>To pay</span><span>{inr(total)}</span></div>
        <p className="muted small">Cash on delivery. The final amount is confirmed by the server using the restaurant’s current prices.</p>
        {err && <p className="error">{err}</p>}
        <button className="btn block" disabled={busy}>{busy ? 'Placing order…' : 'Place order'}</button>
      </aside>
    </form>
  );
}
