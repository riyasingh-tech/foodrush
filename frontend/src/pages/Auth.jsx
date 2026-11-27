import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const home = (role) => (role === 'owner' ? '/owner' : role === 'admin' ? '/admin' : '/');

export function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ email: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr('');
    try { nav(home((await login(f)).role)); } catch (x) { setErr(x.message); setBusy(false); }
  };
  return (
    <form className="card auth" onSubmit={submit}>
      <h1>Welcome back</h1>
      <label>Email<input type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
      <label>Password<input type="password" required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></label>
      {err && <p className="error">{err}</p>}
      <button className="btn" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
      <p className="muted">New here? <Link to="/register">Create an account</Link></p>
    </form>
  );
}

export function Register() {
  const { register } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ name: '', email: '', password: '', role: 'customer' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr('');
    try { nav(home((await register(f)).role)); } catch (x) { setErr(x.message); setBusy(false); }
  };
  return (
    <form className="card auth" onSubmit={submit}>
      <h1>Create your account</h1>
      <label>Name<input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
      <label>Email<input type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
      <label>Password<input type="password" minLength={6} required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></label>
      <label>I want to
        <select value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}>
          <option value="customer">Order food</option>
          <option value="owner">Run a restaurant</option>
        </select>
      </label>
      {err && <p className="error">{err}</p>}
      <button className="btn" disabled={busy}>{busy ? 'Creating…' : 'Sign up'}</button>
      <p className="muted">Already have an account? <Link to="/login">Log in</Link></p>
    </form>
  );
}
