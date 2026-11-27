import { createContext, useContext, useEffect, useState } from 'react';
import { api, setTokens, hasTokens } from '../api.js';
import { closeSocket } from '../socket.js';

const Ctx = createContext();
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(hasTokens());

  useEffect(() => {
    if (!hasTokens()) return;
    api('/auth/me').then((d) => setUser(d.user)).catch(() => setTokens(null)).finally(() => setLoading(false));
  }, []);

  const authenticate = async (path, body) => {
    const d = await api(path, { method: 'POST', body });
    setTokens({ accessToken: d.accessToken, refreshToken: d.refreshToken });
    setUser(d.user);
    return d.user;
  };
  const login = (body) => authenticate('/auth/login', body);
  const register = (body) => authenticate('/auth/register', body);
  const logout = async () => {
    try { await api('/auth/logout', { method: 'POST' }); } catch { /* already logged out */ }
    closeSocket();
    setTokens(null);
    setUser(null);
  };

  return <Ctx.Provider value={{ user, loading, login, register, logout }}>{children}</Ctx.Provider>;
}
