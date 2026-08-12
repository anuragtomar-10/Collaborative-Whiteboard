export default function TopBar({
  boardName,
  roomId,
  users,
  connected,
  onExportPNG,
  onExportPDF,
  onLeave,
  userName,
}) {
  return (
    <div className="bg-white border-b px-4 py-3 flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-3">
        <span className="font-bold text-blue-600">CollabBoard</span>
        <span className="text-gray-400">|</span>
        <span className="font-medium">{boardName}</span>
        <span className="text-xs bg-gray-100 px-2 py-1 rounded font-mono">{roomId}</span>
      </div>

      <div className="flex items-center gap-3">
        {/* Connection status */}
        <span className={`text-xs ${connected ? 'text-green-600' : 'text-red-500'}`}>
          {connected ? '● Connected' : '● Disconnected'}
        </span>

        {/* Active users */}
        <span className="text-sm text-gray-600">
          👥 {users.length} online
        </span>

        <button
          onClick={onExportPNG}
          className="text-sm px-3 py-1 bg-gray-100 rounded-lg hover:bg-gray-200"
        >
          PNG
        </button>
        <button
          onClick={onExportPDF}
          className="text-sm px-3 py-1 bg-gray-100 rounded-lg hover:bg-gray-200"
        >
          PDF
        </button>

        <span className="text-sm text-gray-500">{userName}</span>
        <button
          onClick={onLeave}
          className="text-sm px-3 py-1 bg-red-50 text-red-600 rounded-lg hover:bg-red-100"
        >
          Leave
        </button>
      </div>
    </div>
  );
}
