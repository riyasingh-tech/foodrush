import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { Thumb, VegDot, Rating, inr, Empty } from '../components/Bits.jsx';

export default function RestaurantDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const { cart, add, change, total } = useCart();
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => { api(`/restaurants/${id}`).then(setData).catch((e) => setErr(e.message)); }, [id]);
  if (err) return <p className="error">{err}</p>;
  if (!data) return <p className="muted">Loading menu…</p>;

  const { restaurant, menu } = data;
  const canOrder = !user || user.role === 'customer';
  const groups = menu.reduce((g, m) => ((g[m.category || 'Other'] ||= []).push(m), g), {});
  const mine = cart.restaurant?._id === restaurant._id ? cart.items : [];

  return (
    <div className="split">
      <div>
        <div className="rest-head">
          <Thumb image={restaurant.image} name={restaurant.name} cuisine={restaurant.cuisine} className="avatar" />
          <div>
            <h1>{restaurant.name}</h1>
            <p className="muted">{restaurant.cuisine} · {restaurant.address}</p>
            <p className="meta"><Rating value={restaurant.ratingAvg} count={restaurant.ratingCount} /> <span>{restaurant.deliveryTime} mins</span> <span>{inr(restaurant.costForTwo)} for two</span>{restaurant.isVeg && <span className="vegtag">Pure veg</span>}</p>
            {restaurant.description && <p>{restaurant.description}</p>}
          </div>
        </div>
        {menu.length === 0 && <Empty title="Menu coming soon">This kitchen hasn’t added dishes yet.</Empty>}
        {Object.entries(groups).map(([cat, items]) => (
          <section key={cat}>
            <h2>{cat}</h2>
            {items.map((m) => (
              <div key={m._id} className="dish">
                <div>
                  <div className="dishname"><VegDot veg={m.isVeg} /><strong>{m.name}</strong></div>
                  {m.description && <p className="muted small">{m.description}</p>}
                  <p>{inr(m.price)}</p>
                </div>
                {canOrder
                  ? <button className="btn sm" onClick={() => add(restaurant, m)}>Add</button>
                  : <span className="muted small">Log in as a customer to order</span>}
              </div>
            ))}
          </section>
        ))}
      </div>

      <aside className="card side">
        <h3>Your cart</h3>
        {mine.length === 0 ? <p className="muted">Add a dish to get started.</p> : (
          <>
            {mine.map((i) => (
              <div key={i._id} className="line">
                <span>{i.name}</span>
                <span className="qty">
                  <button onClick={() => change(i._id, -1)} aria-label="Remove one">−</button>
                  {i.qty}
                  <button onClick={() => change(i._id, 1)} aria-label="Add one">+</button>
                </span>
                <span>{inr(i.qty * i.price)}</span>
              </div>
            ))}
            <div className="line total"><span>Total</span><span>{inr(total)}</span></div>
            <Link className="btn block" to={user ? '/cart' : '/login'}>{user ? 'Go to checkout' : 'Log in to checkout'}</Link>
          </>
        )}
      </aside>
    </div>
  );
}
