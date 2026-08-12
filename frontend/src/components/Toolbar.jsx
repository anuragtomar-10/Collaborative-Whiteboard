const COLORS = ['#000000', '#ef4444', '#3b82f6', '#22c55e', '#f59e0b', '#a855f7'];

export default function Toolbar({
  tool,
  setTool,
  color,
  setColor,
  strokeWidth,
  setStrokeWidth,
  onUndo,
  onRedo,
}) {
  return (
    <div className="bg-white border-b px-4 py-2 flex flex-wrap items-center gap-3">
      {/* Pencil / Eraser */}
      <button
        onClick={() => setTool('pencil')}
        className={`px-3 py-1.5 rounded-lg text-sm font-medium ${
          tool === 'pencil' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 hover:bg-gray-200'
        }`}
      >
        ✏️ Pencil
      </button>
      <button
        onClick={() => setTool('eraser')}
        className={`px-3 py-1.5 rounded-lg text-sm font-medium ${
          tool === 'eraser' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 hover:bg-gray-200'
        }`}
      >
        🧹 Eraser
      </button>

      <div className="w-px h-6 bg-gray-300" />

      {/* Colors */}
      {COLORS.map((c) => (
        <button
          key={c}
          onClick={() => { setColor(c); setTool('pencil'); }}
          className={`w-7 h-7 rounded-full border-2 ${
            color === c && tool === 'pencil' ? 'border-blue-500 scale-110' : 'border-gray-300'
          }`}
          style={{ backgroundColor: c }}
        />
      ))}

      <div className="w-px h-6 bg-gray-300" />

      {/* Stroke width */}
      <label className="text-sm text-gray-600 flex items-center gap-2">
        Size
        <input
          type="range"
          min="1"
          max="20"
          value={strokeWidth}
          onChange={(e) => setStrokeWidth(Number(e.target.value))}
          className="w-24"
        />
        <span className="w-6 text-center">{strokeWidth}</span>
      </label>

      <div className="w-px h-6 bg-gray-300" />

      {/* Undo / Redo */}
      <button
        onClick={onUndo}
        className="px-3 py-1.5 rounded-lg text-sm bg-gray-100 hover:bg-gray-200"
      >
        ↩ Undo
      </button>
      <button
        onClick={onRedo}
        className="px-3 py-1.5 rounded-lg text-sm bg-gray-100 hover:bg-gray-200"
      >
        ↪ Redo
      </button>
    </div>
  );
}
