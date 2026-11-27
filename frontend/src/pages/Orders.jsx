import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { getSocket } from '../socket.js';
import { Tracker, inr, Empty } from '../components/Bits.jsx';

export default function Orders() {
  const [orders, setOrders] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => { api('/orders/mine').then((d) => setOrders(d.orders)).catch((e) => setErr(e.message)); }, []);

  // one socket room per order; rooms are lost on reconnect, so join again on every connect
  useEffect(() => {
    if (!orders) return;
    const s = getSocket();
    const live = orders.filter((o) => o.status !== 'delivered').map((o) => o._id);
    const join = () => live.forEach((id) => s.emit('order:join', id));
    const onStatus = ({ orderId, status }) => setOrders((p) => p.map((o) => (o._id === orderId ? { ...o, status } : o)));
    s.on('connect', join);
    s.on('order:status', onStatus);
    if (s.connected) join();
    return () => { s.off('connect', join); s.off('order:status', onStatus); };
  }, [orders === null]); // eslint-disable-line react-hooks/exhaustive-deps

  const rate = async (o, n) => {
    try { await api(`/orders/${o._id}/rating`, { method: 'PATCH', body: { rating: n } }); setOrders((p) => p.map((x) => (x._id === o._id ? { ...x, rating: n } : x))); }
    catch (e) { setErr(e.message); }
  };

  if (err) return <p className="error">{err}</p>;
  if (!orders) return <p className="muted">Loading your orders…</p>;
  if (!orders.length) return <Empty title="No orders yet"><Link to="/">Find a restaurant</Link> to place your first order.</Empty>;

  return (
    <>
      <h1>My orders</h1>
      {orders.map((o) => (
        <article key={o._id} className="card pad order">
          <div className="between">
            <h3>{o.restaurant?.name}</h3>
            <strong>{inr(o.total)}</strong>
          </div>
          <p className="muted small">{new Date(o.createdAt).toLocaleString('en-IN')}</p>
          <p>{o.items.map((i) => `${i.qty} × ${i.name}`).join(', ')}</p>
          <Tracker status={o.status} />
          {o.status === 'delivered' && (
            <div className="rate">
              {o.rating ? <span className="muted">You rated this order {o.rating} ★</span> : (
                <>
                  <span className="muted">Rate your order</span>
                  {[1, 2, 3, 4, 5].map((n) => <button key={n} className="star" onClick={() => rate(o, n)} aria-label={`${n} stars`}>★</button>)}
                </>
              )}
            </div>
          )}
        </article>
      ))}
    </>
  );
}
