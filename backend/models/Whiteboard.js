const mongoose = require('mongoose');

// Each stroke is one drawing action (pencil or eraser)
const strokeSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    points: [{ x: Number, y: Number }],
    color: String,
    width: Number,
    tool: { type: String, enum: ['pencil', 'eraser'], default: 'pencil' },
    userId: String,
    userName: String,
  },
  { _id: false }
);

const whiteboardSchema = new mongoose.Schema(
  {
    roomId: { type: String, required: true, unique: true },
    name: { type: String, required: true, trim: true },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    // All strokes on the board — simple operation-based storage
    strokes: [strokeSchema],
    // Index for undo/redo: strokes[0..historyIndex] are "active"
    historyIndex: { type: Number, default: -1 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Whiteboard', whiteboardSchema);
