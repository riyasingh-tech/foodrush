import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { Thumb, Rating, Empty, cuisineEmoji, inr } from '../components/Bits.jsx';

const FILTERS = [
  ['rating', 'Rating 4.0+'],
  ['veg', 'Pure veg'],
  ['fast', 'Fast delivery'],
  ['budget', 'Under ₹300 for two'],
];

export default function Restaurants() {
  const [q, setQ] = useState('');
  const [cuisine, setCuisine] = useState('');
  const [on, setOn] = useState({});
  const [page, setPage] = useState(1);
  const [cuisines, setCuisines] = useState([]);
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => { api('/restaurants/cuisines').then((d) => setCuisines(d.cuisines)).catch(() => {}); }, []);

  useEffect(() => {
    const params = new URLSearchParams({ q, page });
    if (cuisine) params.set('cuisine', cuisine);
    Object.keys(on).forEach((k) => on[k] && params.set(k, '1'));
    const t = setTimeout(() => api(`/restaurants?${params}`).then((d) => { setData(d); setErr(''); }).catch((e) => setErr(e.message)), 250);
    return () => clearTimeout(t);
  }, [q, cuisine, on, page]);

  const reset = () => setPage(1);
  const anyFilter = q || cuisine || Object.values(on).some(Boolean);

  return (
    <>
      <section className="hero">
        <h1>Order food you love,<br />tracked live to your door.</h1>
        <input className="search" placeholder="Search for restaurant or cuisine" value={q} onChange={(e) => { setQ(e.target.value); reset(); }} />
      </section>

      {cuisines.length > 0 && (
        <section>
          <h2>What’s on your mind?</h2>
          <div className="cuisines">
            {cuisines.map((c) => (
              <button key={c} className={`cz ${cuisine === c ? 'on' : ''}`} onClick={() => { setCuisine(cuisine === c ? '' : c); reset(); }}>
                <span className="ico">{cuisineEmoji(c)}</span>
                <span>{c}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      <section>
        <h2>{cuisine ? `${cuisine} restaurants` : 'Restaurants to explore'}</h2>
        <div className="filters">
          {FILTERS.map(([k, text]) => (
            <button key={k} className={`fpill ${on[k] ? 'on' : ''}`} onClick={() => { setOn({ ...on, [k]: !on[k] }); reset(); }}>{text}</button>
          ))}
          {anyFilter && <button className="fpill clear" onClick={() => { setQ(''); setCuisine(''); setOn({}); reset(); }}>Clear all</button>}
        </div>

        {err && <p className="error">{err}</p>}
        {!data && !err && <p className="muted">Loading restaurants…</p>}
        {data && data.restaurants.length === 0 && <Empty title="No restaurants match">Try removing a filter or searching something else.</Empty>}
        <div className="grid">
          {data?.restaurants.map((r) => (
            <Link key={r._id} to={`/restaurant/${r._id}`} className="rcard">
              <Thumb image={r.image} name={r.name} cuisine={r.cuisine} className="cover" />
              <div className="rbody">
                <div className="between"><h3>{r.name}</h3><Rating value={r.ratingAvg} count={r.ratingCount} /></div>
                <div className="between muted"><span>{r.cuisine}</span><span>{inr(r.costForTwo)} for two</span></div>
                <p className="muted small">{r.deliveryTime} mins · {r.address}</p>
              </div>
            </Link>
          ))}
        </div>
        {data && data.pages > 1 && (
          <div className="pager">
            <button className="btn ghost sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
            <span className="muted">Page {data.page} of {data.pages}</span>
            <button className="btn ghost sm" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        )}
      </section>
    </>
  );
}
