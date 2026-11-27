import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { Empty } from '../components/Bits.jsx';

export default function Admin() {
  const [list, setList] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api('/restaurants/admin/all').then((d) => setList(d.restaurants)).catch((e) => setErr(e.message)); }, []);

  const toggle = async (id) => {
    try { const d = await api(`/restaurants/${id}/active`, { method: 'PATCH' }); setList((p) => p.map((r) => (r._id === id ? { ...r, isActive: d.restaurant.isActive } : r))); }
    catch (e) { setErr(e.message); }
  };
  const remove = async (r) => {
    if (!window.confirm(`Remove ${r.name} and its menu? This cannot be undone.`)) return;
    try { await api(`/restaurants/${r._id}`, { method: 'DELETE' }); setList((p) => p.filter((x) => x._id !== r._id)); }
    catch (e) { setErr(e.message); }
  };

  if (!list) return err ? <p className="error">{err}</p> : <p className="muted">Loading…</p>;
  return (
    <>
      <h1>Restaurants</h1>
      {err && <p className="error">{err}</p>}
      {!list.length && <Empty title="No restaurants yet">Owners will appear here after they set up a kitchen.</Empty>}
      {list.map((r) => (
        <div key={r._id} className="card pad between row">
          <div>
            <strong>{r.name}</strong> <span className={`pill ${r.isActive ? 'ok' : 'off'}`}>{r.isActive ? 'Visible' : 'Hidden'}</span>
            <p className="muted small">{r.cuisine} · Owner: {r.owner?.name} ({r.owner?.email})</p>
          </div>
          <div className="actions">
            <button className="btn ghost sm" onClick={() => toggle(r._id)}>{r.isActive ? 'Hide' : 'Show'}</button>
            <button className="btn danger sm" onClick={() => remove(r)}>Remove</button>
          </div>
        </div>
      ))}
    </>
  );
}
