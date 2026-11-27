export const inr = (n) => '₹' + Number(n).toLocaleString('en-IN');

const EMOJI = [['biryani', '🍚'], ['pizza', '🍕'], ['burger', '🍔'], ['chinese', '🥡'], ['north', '🍛'], ['south', '🥞'], ['dessert', '🍰'], ['cake', '🍰'], ['cafe', '☕'], ['coffee', '☕'], ['roll', '🌯'], ['italian', '🍝'], ['street', '🥙'], ['thali', '🍱'], ['healthy', '🥗']];
export const cuisineEmoji = (c = '') => EMOJI.find(([k]) => c.toLowerCase().includes(k))?.[1] || '🍽️';
const hue = (name = '') => [...name].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 360, 7);

export function Thumb({ image, name, cuisine, className = '' }) {
  const style = image ? { backgroundImage: `url(${image})` } : { background: `hsl(${hue(name)} 75% 93%)` };
  return <div className={`thumb ${className}`} style={style}>{!image && cuisineEmoji(cuisine)}</div>;
}

export const VegDot = ({ veg }) => (
  <span className={`vegdot ${veg === false ? 'non' : 'veg'}`} title={veg === false ? 'Non-veg' : 'Veg'}><i /></span>
);

export const Rating = ({ value, count }) =>
  count > 0 ? <span className="rating">{Number(value).toFixed(1)} ★</span> : <span className="rating new">New</span>;

export const STEPS = [
  ['placed', 'Order placed'],
  ['preparing', 'Preparing'],
  ['out_for_delivery', 'Out for delivery'],
  ['delivered', 'Delivered'],
];
export const NEXT = { placed: 'preparing', preparing: 'out_for_delivery', out_for_delivery: 'delivered' };
export const label = (s) => STEPS.find((x) => x[0] === s)?.[1] || s;

export function Tracker({ status }) {
  const at = STEPS.findIndex((s) => s[0] === status);
  return (
    <ol className="tracker">
      {STEPS.map(([key, text], i) => (
        <li key={key} className={i < at ? 'done' : i === at ? 'now' : ''}>
          <span className="dot" />
          <span>{text}</span>
        </li>
      ))}
    </ol>
  );
}

export function Empty({ title, children }) {
  return (
    <div className="empty">
      <h3>{title}</h3>
      <p className="muted">{children}</p>
    </div>
  );
}
