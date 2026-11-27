import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { getSocket } from '../socket.js';
import { Tracker, VegDot, NEXT, label, inr, Empty } from '../components/Bits.jsx';

export default function Owner() {
  const [rest, setRest] = useState(null);
  const [menu, setMenu] = useState([]);
  const [state, setState] = useState('loading');
  const [tab, setTab] = useState('orders');
  const [err, setErr] = useState('');

  const load = async () => {
    try { const d = await api('/restaurants/me'); setRest(d.restaurant); setMenu(d.menu); setState('ok'); }
    catch (e) { if (e.status === 404) setState('none'); else { setErr(e.message); setState('error'); } }
  };
  useEffect(() => { load(); }, []);

  if (state === 'loading') return <p className="muted">Loading your kitchen…</p>;
  if (state === 'error') return <p className="error">{err}</p>;
  if (state === 'none') return <CreateRestaurant onDone={load} />;

  return (
    <>
      <h1>{rest.name}</h1>
      <div className="tabs">
        {[['orders', 'Orders'], ['menu', 'Menu'], ['stats', 'Sales']].map(([k, t]) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{t}</button>
        ))}
      </div>
      {tab === 'orders' && <OrdersTab />}
      {tab === 'menu' && <MenuTab menu={menu} setMenu={setMenu} />}
      {tab === 'stats' && <StatsTab />}
    </>
  );
}

function CreateRestaurant({ onDone }) {
  const [f, setF] = useState({ name: '', cuisine: '', address: '', description: '', image: '', deliveryTime: 30, costForTwo: 300, isVeg: false });
  const [err, setErr] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setErr('');
    try { await api('/restaurants', { method: 'POST', body: { ...f, deliveryTime: Number(f.deliveryTime), costForTwo: Number(f.costForTwo) } }); onDone(); } catch (x) { setErr(x.message); }
  };
  return (
    <form className="card auth" onSubmit={submit}>
      <h1>Set up your restaurant</h1>
      <label>Restaurant name<input required value={f.name} onChange={set('name')} /></label>
      <label>Cuisine<input required value={f.cuisine} onChange={set('cuisine')} placeholder="e.g. South Indian" /></label>
      <label>Address<input required value={f.address} onChange={set('address')} /></label>
      <label>Delivery time (minutes)<input required type="number" min="10" max="90" value={f.deliveryTime} onChange={set('deliveryTime')} /></label>
      <label>Cost for two (₹)<input required type="number" min="50" value={f.costForTwo} onChange={set('costForTwo')} /></label>
      <label className="check"><input type="checkbox" checked={f.isVeg} onChange={(e) => setF({ ...f, isVeg: e.target.checked })} /> Pure vegetarian kitchen</label>
      <label>Short description<textarea rows={2} value={f.description} onChange={set('description')} /></label>
      <label>Image link (optional)<input value={f.image} onChange={set('image')} placeholder="https://…" /></label>
      {err && <p className="error">{err}</p>}
      <button className="btn">Create restaurant</button>
    </form>
  );
}

function OrdersTab() {
  const [orders, setOrders] = useState(null);
  const [toast, setToast] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    api('/orders/restaurant').then((d) => setOrders(d.orders)).catch((e) => setErr(e.message));
    const s = getSocket();
    const join = () => s.emit('restaurant:join');
    const onNew = (o) => {
      setOrders((p) => (p && !p.some((x) => x._id === o._id) ? [o, ...p] : p));
      setToast(`New order from ${o.customer?.name}`);
      setTimeout(() => setToast(''), 4000);
    };
    s.on('connect', join);
    s.on('order:new', onNew);
    if (s.connected) join();
    return () => { s.off('connect', join); s.off('order:new', onNew); };
  }, []);

  const advance = async (o) => {
    try {
      const d = await api(`/orders/${o._id}/status`, { method: 'PATCH', body: { status: NEXT[o.status] } });
      setOrders((p) => p.map((x) => (x._id === o._id ? { ...x, status: d.order.status } : x)));
    } catch (e) { setErr(e.message); }
  };

  if (!orders) return err ? <p className="error">{err}</p> : <p className="muted">Loading orders…</p>;
  return (
    <>
      {toast && <div className="toast">{toast}</div>}
      {err && <p className="error">{err}</p>}
      {!orders.length && <Empty title="No orders yet">New orders appear here instantly, no refresh needed.</Empty>}
      {orders.map((o) => (
        <article key={o._id} className="card pad order">
          <div className="between">
            <h3>{o.customer?.name}</h3>
            <strong>{inr(o.total)}</strong>
          </div>
          <p>{o.items.map((i) => `${i.qty} × ${i.name}`).join(', ')}</p>
          <p className="muted small">Deliver to: {o.address}</p>
          <Tracker status={o.status} />
          {NEXT[o.status] && <button className="btn sm" onClick={() => advance(o)}>Mark as {label(NEXT[o.status]).toLowerCase()}</button>}
        </article>
      ))}
    </>
  );
}

function MenuTab({ menu, setMenu }) {
  const blank = { name: '', price: '', category: 'Mains', description: '', image: '', isVeg: 'true' };
  const [f, setF] = useState(blank);
  const [err, setErr] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const add = async (e) => {
    e.preventDefault(); setErr('');
    try { const d = await api('/restaurants/me/menu', { method: 'POST', body: { ...f, price: Number(f.price), isVeg: f.isVeg === 'true' } }); setMenu([...menu, d.item]); setF(blank); }
    catch (x) { setErr(x.message); }
  };
  const toggle = async (m) => {
    try { const d = await api(`/restaurants/me/menu/${m._id}`, { method: 'PUT', body: { isAvailable: !m.isAvailable } }); setMenu(menu.map((x) => (x._id === m._id ? d.item : x))); }
    catch (x) { setErr(x.message); }
  };
  const remove = async (m) => {
    if (!window.confirm(`Delete ${m.name}?`)) return;
    try { await api(`/restaurants/me/menu/${m._id}`, { method: 'DELETE' }); setMenu(menu.filter((x) => x._id !== m._id)); }
    catch (x) { setErr(x.message); }
  };

  return (
    <div className="split">
      <div>
        {!menu.length && <Empty title="Your menu is empty">Add your first dish using the form.</Empty>}
        {menu.map((m) => (
          <div key={m._id} className="card pad between row">
            <div>
              <VegDot veg={m.isVeg} /> <strong>{m.name}</strong> <span className={`pill ${m.isAvailable ? 'ok' : 'off'}`}>{m.isAvailable ? 'Available' : 'Sold out'}</span>
              <p className="muted small">{m.category} · {inr(m.price)}</p>
            </div>
            <div className="actions">
              <button className="btn ghost sm" onClick={() => toggle(m)}>{m.isAvailable ? 'Mark sold out' : 'Mark available'}</button>
              <button className="btn danger sm" onClick={() => remove(m)}>Delete</button>
            </div>
          </div>
        ))}
      </div>
      <form className="card side" onSubmit={add}>
        <h3>Add a dish</h3>
        <label>Name<input required value={f.name} onChange={set('name')} /></label>
        <label>Price (₹)<input required type="number" min="1" value={f.price} onChange={set('price')} /></label>
        <label>Category<input value={f.category} onChange={set('category')} /></label>
        <label>Type<select value={f.isVeg} onChange={set('isVeg')}><option value="true">Veg</option><option value="false">Non-veg</option></select></label>
        <label>Description<input value={f.description} onChange={set('description')} /></label>
        {err && <p className="error">{err}</p>}
        <button className="btn block">Add dish</button>
      </form>
    </div>
  );
}

function StatsTab() {
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api('/orders/analytics').then(setD).catch((e) => setErr(e.message)); }, []);
  if (!d) return err ? <p className="error">{err}</p> : <p className="muted">Crunching numbers…</p>;
  const max = Math.max(1, ...d.perDay.map((x) => x.sales));
  const topMax = Math.max(1, ...d.topDishes.map((x) => x.qty));
  return (
    <>
      <div className="stats">
        <div className="card pad"><p className="muted">Total orders</p><h2>{d.summary.orders}</h2></div>
        <div className="card pad"><p className="muted">Total sales</p><h2>{inr(d.summary.sales)}</h2></div>
      </div>
      <div className="card pad">
        <h3>Sales per day (last 7 days with orders)</h3>
        {!d.perDay.length && <p className="muted">No sales yet.</p>}
        {d.perDay.map((x) => (
          <div key={x._id} className="bar"><span>{x._id}</span><div><i style={{ width: `${(x.sales / max) * 100}%` }} /></div><span>{inr(x.sales)}</span></div>
        ))}
      </div>
      <div className="card pad">
        <h3>Most ordered dishes</h3>
        {!d.topDishes.length && <p className="muted">No orders yet.</p>}
        {d.topDishes.map((x) => (
          <div key={x._id} className="bar"><span>{x._id}</span><div><i style={{ width: `${(x.qty / topMax) * 100}%` }} /></div><span>{x.qty}</span></div>
        ))}
      </div>
    </>
  );
}
