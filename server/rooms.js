// Group discussion with real people. Voice goes directly between browsers (WebRTC);
// this server only introduces them to each other and shares the transcript.
import { Server } from 'socket.io';
import { assess, reportFor } from './modules.js';
import { signInRequired, verifyToken } from './auth.js';

const MAX_PEOPLE = 6;
const MAX_REPORTS_PER_HOUR = 60; // protects your Gemini quota
let recent = [];

export function startRooms(server, origin) {
  const io = new Server(server, { cors: { origin }, maxHttpBufferSize: 100000 });
  const rooms = new Map();

  // Only signed-in people get into friends rooms, when sign-in is switched on.
  io.use(async (socket, next) => {
    if (!signInRequired()) return next();
    try {
      await verifyToken(socket.handshake.auth?.token);
      next();
    } catch (err) {
      console.warn('Sign-in check failed:', err.code || err.message);
      next(new Error('Sign in again to use friends rooms.'));
    }
  });

  io.on('connection', (socket) => {
    let code = null;

    socket.on('join', (data, reply) => {
      if (typeof reply !== 'function' || code) return;
      const wanted = String(data?.code || '').trim().toUpperCase().slice(0, 12);
      const name = String(data?.name || '').trim().slice(0, 20);
      if (!wanted || !name) return reply({ error: 'Enter your name and a room code.' });
      const creating = data?.create === true;
      if (creating && rooms.has(wanted)) return reply({ error: 'That code is already in use. Try again.' });
      if (!creating && !rooms.has(wanted)) {
        return reply({ error: 'No room with this code. Check it, and ask your friend to stay in the room.' });
      }
      const room = rooms.get(wanted) || { topic: String(data?.topic || '').slice(0, 200), people: new Map(), lines: [] };
      if (room.ended) return reply({ error: 'This discussion has already finished.' });
      if (room.people.size >= MAX_PEOPLE) return reply({ error: 'This room is full.' });
      // "You" and AI names would confuse the report; duplicate names would too.
      if (name === 'You' || [...room.people.values()].some((n) => n.toLowerCase() === name.toLowerCase())) {
        return reply({ error: 'That name is taken. Use another.' });
      }
      const others = [...room.people].map(([id, n]) => ({ id, name: n }));
      room.people.set(socket.id, name);
      rooms.set(wanted, room);
      code = wanted;
      socket.join(code);
      socket.to(code).emit('joined', { id: socket.id, name });
      reply({ topic: room.topic, others, lines: room.lines });
    });

    socket.on('signal', (data) => {
      const room = rooms.get(code);
      if (room?.people.has(data?.to)) io.to(data.to).emit('signal', { from: socket.id, signal: data.signal });
    });

    socket.on('line', (text) => {
      const room = rooms.get(code);
      const said = String(text || '').trim().slice(0, 600);
      if (!room || !said || room.ended || room.scoring) return;
      const line = { speaker: room.people.get(socket.id), text: said };
      room.lines = [...room.lines, line].slice(-200);
      io.to(code).emit('line', line);
    });

    // Ends the discussion for everyone and sends each person their report and all the ranks.
    socket.on('end', async () => {
      const room = rooms.get(code);
      if (!room || room.ended || room.scoring) return;
      if (!room.lines.length) return socket.emit('endfailed', 'Nobody has spoken yet.');
      recent = recent.filter((time) => Date.now() - time < 3600000);
      if (recent.length >= MAX_REPORTS_PER_HOUR) return socket.emit('endfailed', 'VOX is at its usage limit. Try again later.');
      recent.push(Date.now());
      room.scoring = true;
      const roomCode = code;
      const members = [...room.people];
      io.to(roomCode).emit('scoring');
      try {
        const people = await assess(room.topic, room.lines, members.map(([, name]) => name));
        room.ended = true;
        for (const [id, name] of members) io.to(id).emit('result', reportFor(name, people));
      } catch (err) {
        console.error(err);
        io.to(roomCode).emit('endfailed', 'Scoring failed. Wait a minute and press the button again.');
      } finally {
        room.scoring = false;
      }
    });

    socket.on('disconnect', () => {
      const room = rooms.get(code);
      if (!room) return;
      room.people.delete(socket.id);
      socket.to(code).emit('left', socket.id);
      if (!room.people.size) rooms.delete(code);
    });
  });
}
