import jwt from 'jsonwebtoken';
import User from './models/User.js';
import Order from './models/Order.js';
import Restaurant from './models/Restaurant.js';

export default function initSocket(io) {
  // JWT is verified during the handshake
  io.use(async (socket, next) => {
    try {
      const { id } = jwt.verify(socket.handshake.auth.token, process.env.JWT_ACCESS_SECRET);
      const user = await User.findById(id);
      if (!user) throw new Error('no user');
      socket.user = user;
      next();
    } catch {
      next(new Error('Unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    const me = socket.user;

    // owners listen for new orders on their restaurant room
    socket.on('restaurant:join', async () => {
      if (me.role !== 'owner') return;
      const r = await Restaurant.findOne({ owner: me._id });
      if (r) socket.join(`restaurant:${r._id}`);
    });

    // each order has its own room: only its customer or restaurant owner can join
    socket.on('order:join', async (orderId, ack) => {
      try {
        const o = await Order.findById(orderId).populate('restaurant', 'owner');
        const ok = o && (String(o.customer) === String(me._id) || String(o.restaurant.owner) === String(me._id));
        if (ok) socket.join(`order:${orderId}`);
        if (typeof ack === 'function') ack({ ok: !!ok });
      } catch {
        if (typeof ack === 'function') ack({ ok: false });
      }
    });
  });
}
