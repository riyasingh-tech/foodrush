import { io } from 'socket.io-client';
import { getTokens } from './api.js';

let socket = null;
export function getSocket() {
  if (!socket && getTokens()) {
    socket = io(import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000', {
      auth: (cb) => cb({ token: getTokens()?.accessToken }),
    });
  }
  return socket;
}
export function closeSocket() {
  socket?.disconnect();
  socket = null;
}
