const BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const NO_REFRESH = ['/auth/login', '/auth/register', '/auth/refresh'];

let tokens = JSON.parse(localStorage.getItem('tokens') || 'null');
export const hasTokens = () => !!tokens;
export const getTokens = () => tokens;
export const setTokens = (t) => {
  tokens = t;
  if (t) localStorage.setItem('tokens', JSON.stringify(t));
  else localStorage.removeItem('tokens');
};

export async function api(path, { method = 'GET', body } = {}) {
  const send = () =>
    fetch(BASE + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(tokens ? { Authorization: `Bearer ${tokens.accessToken}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });

  let res = await send();
  // access token expired -> use the refresh token once, then retry
  if (res.status === 401 && tokens?.refreshToken && !NO_REFRESH.includes(path)) {
    const r = await fetch(BASE + '/auth/refresh', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: tokens.refreshToken }),
    });
    if (r.ok) {
      setTokens({ ...tokens, accessToken: (await r.json()).accessToken });
      res = await send();
    } else {
      setTokens(null);
      window.location.href = '/login';
    }
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.message || 'Something went wrong'), { status: res.status });
  return data;
}
