const express = require('express');
const crypto = require('crypto');
const Whiteboard = require('../models/Whiteboard');
const ChatMessage = require('../models/ChatMessage');
const auth = require('../middleware/auth');

const router = express.Router();

// Generate a short room code like "A3F9K2"
const generateRoomId = () => crypto.randomBytes(3).toString('hex').toUpperCase();

// POST /api/whiteboards — create a new board
router.post('/', auth, async (req, res) => {
  try {
    const { name } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Board name is required' });
    }

    const roomId = generateRoomId();
    const board = await Whiteboard.create({
      roomId,
      name: name.trim(),
      ownerId: req.user._id,
      strokes: [],
      historyIndex: -1,
    });

    res.status(201).json({
      id: board._id,
      roomId: board.roomId,
      name: board.name,
      ownerId: board.ownerId,
      createdAt: board.createdAt,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/whiteboards — list user's boards
router.get('/', auth, async (req, res) => {
  try {
    const boards = await Whiteboard.find({ ownerId: req.user._id })
      .select('roomId name createdAt updatedAt')
      .sort({ updatedAt: -1 });

    res.json(boards);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/whiteboards/:roomId — get board state (strokes + chat)
router.get('/:roomId', auth, async (req, res) => {
  try {
    const board = await Whiteboard.findOne({ roomId: req.params.roomId.toUpperCase() });
    if (!board) {
      return res.status(404).json({ message: 'Board not found' });
    }

    const messages = await ChatMessage.find({ roomId: board.roomId })
      .sort({ timestamp: -1 })
      .limit(50)
      .lean();

    // Return active strokes only (respects undo history)
    const activeStrokes = board.strokes.slice(0, board.historyIndex + 1);

    res.json({
      roomId: board.roomId,
      name: board.name,
      ownerId: board.ownerId,
      strokes: activeStrokes,
      historyIndex: board.historyIndex,
      messages: messages.reverse(),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
