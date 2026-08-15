const jwt = require('jsonwebtoken');
const Whiteboard = require('../models/Whiteboard');
const ChatMessage = require('../models/ChatMessage');

// Track who is in each room: { roomId: Map<socketId, { userId, name, color }> }
const rooms = new Map();

const CURSOR_COLORS = ['#ef4444', '#3b82f6', '#22c55e', '#f59e0b', '#a855f7', '#ec4899'];

function getRoomUsers(roomId) {
  const room = rooms.get(roomId);
  if (!room) return [];
  return Array.from(room.values());
}

function setupSocket(io) {
  // Verify JWT when client connects via Socket.IO
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) return next(new Error('Authentication required'));

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.id;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const { userName } = socket.handshake.auth;
    socket.userName = userName || 'Anonymous';

    // --- JOIN ROOM ---
    socket.on('join-room', async ({ roomId }) => {
      const code = roomId.toUpperCase();
      const board = await Whiteboard.findOne({ roomId: code });
      if (!board) {
        socket.emit('error', { message: 'Room not found' });
        return;
      }

      // Leave previous room if reconnecting on the same socket
      if (socket.roomId) {
        const prevRoom = rooms.get(socket.roomId);
        if (prevRoom) {
          prevRoom.delete(socket.id);
          if (prevRoom.size === 0) rooms.delete(socket.roomId);
        }
        socket.leave(socket.roomId);
      }

      socket.join(code);
      socket.roomId = code;

      if (!rooms.has(code)) rooms.set(code, new Map());

      const color = CURSOR_COLORS[rooms.get(code).size % CURSOR_COLORS.length];
      rooms.get(code).set(socket.id, {
        userId: socket.userId,
        name: socket.userName,
        color,
      });

      const activeStrokes = board.strokes.slice(0, board.historyIndex + 1);

      // Send current state to the joining user
      socket.emit('board-state', {
        strokes: activeStrokes,
        historyIndex: board.historyIndex,
        users: getRoomUsers(code),
      });

      // Update user list for everyone in the room (including the joiner)
      io.to(code).emit('user-joined', { users: getRoomUsers(code) });
    });

    // LEAVE ROOM
    socket.on('leave-room', () => handleLeave(socket));
    socket.on('disconnect', () => handleLeave(socket));

    function handleLeave(socket) {
      if (!socket.roomId) return;
      const code = socket.roomId;
      const room = rooms.get(code);
      if (room) {
        room.delete(socket.id);
        if (room.size === 0) rooms.delete(code);
      }
      socket.to(code).emit('user-left', { users: getRoomUsers(code), socketId: socket.id });
      socket.leave(code);
      socket.roomId = null;
    }

    // DRAWING: client sends a completed stroke 
    socket.on('draw-stroke', async (stroke) => {
      if (!socket.roomId) return;

      const board = await Whiteboard.findOne({ roomId: socket.roomId });
      if (!board) return;

      // New stroke clears any "redo" future
      const newStrokes = board.strokes.slice(0, board.historyIndex + 1);
      newStrokes.push(stroke);

      board.strokes = newStrokes;
      board.historyIndex = newStrokes.length - 1;
      await board.save();

      socket.to(socket.roomId).emit('draw-stroke', stroke);
    });

    //  UNDO
    socket.on('undo', async () => {
      if (!socket.roomId) return;

      const board = await Whiteboard.findOne({ roomId: socket.roomId });
      if (!board || board.historyIndex < 0) return;

      board.historyIndex -= 1;
      await board.save();

      const activeStrokes = board.strokes.slice(0, board.historyIndex + 1);
      io.to(socket.roomId).emit('board-update', {
        strokes: activeStrokes,
        historyIndex: board.historyIndex,
      });
    });

    //  REDO 
    socket.on('redo', async () => {
      if (!socket.roomId) return;

      const board = await Whiteboard.findOne({ roomId: socket.roomId });
      if (!board || board.historyIndex >= board.strokes.length - 1) return;

      board.historyIndex += 1;
      await board.save();

      const activeStrokes = board.strokes.slice(0, board.historyIndex + 1);
      io.to(socket.roomId).emit('board-update', {
        strokes: activeStrokes,
        historyIndex: board.historyIndex,
      });
    });

    //  CURSOR 
    socket.on('cursor-move', ({ x, y }) => {
      if (!socket.roomId) return;
      const room = rooms.get(socket.roomId);
      const user = room?.get(socket.id);
      if (!user) return;

      socket.to(socket.roomId).emit('cursor-move', {
        socketId: socket.id,
        x,
        y,
        name: user.name,
        color: user.color,
      });
    });

    //  CHAT
    socket.on('chat-message', async ({ message }) => {
      if (!socket.roomId || !message?.trim()) return;

      const chatMsg = await ChatMessage.create({
        roomId: socket.roomId,
        senderId: socket.userId,
        senderName: socket.userName,
        message: message.trim(),
      });

      io.to(socket.roomId).emit('chat-message', {
        id: chatMsg._id,
        senderId: chatMsg.senderId,
        senderName: chatMsg.senderName,
        message: chatMsg.message,
        timestamp: chatMsg.timestamp,
      });
    });
  });
}

module.exports = setupSocket;
