import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';

export default function Layout() {
  const { user, logout } = useAuth();
  const { count } = useCart();
  const nav = useNavigate();
  return (
    <>
      <header className="nav">
        <div className="wrap nav-in">
          <Link to="/" className="logo">FoodRush</Link>
          <nav className="links">
            <NavLink to="/" end>Restaurants</NavLink>
            {user?.role === 'customer' && <NavLink to="/orders">My orders</NavLink>}
            {user?.role === 'customer' && <NavLink to="/cart">Cart{count > 0 && <span className="badge">{count}</span>}</NavLink>}
            {user?.role === 'owner' && <NavLink to="/owner">Kitchen</NavLink>}
            {user?.role === 'admin' && <NavLink to="/admin">Admin</NavLink>}
          </nav>
          <div className="who">
            {user ? (
              <>
                <span className="muted">Hi, {user.name.split(' ')[0]}</span>
                <button className="btn ghost sm" onClick={async () => { await logout(); nav('/'); }}>Log out</button>
              </>
            ) : (
              <>
                <Link className="btn ghost sm" to="/login">Log in</Link>
                <Link className="btn sm" to="/register">Sign up</Link>
              </>
            )}
          </div>
        </div>
      </header>
      <main className="wrap page"><Outlet /></main>
    </>
  );
}
