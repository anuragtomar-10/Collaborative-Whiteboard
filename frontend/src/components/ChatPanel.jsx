import { useState, useRef, useEffect } from 'react';

export default function ChatPanel({ messages, onSend, currentUserId, isOpen, setIsOpen }) {
  const [text, setText] = useState('');
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    onSend(text.trim());
    setText('');
  };

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-4 right-4 bg-blue-600 text-white px-4 py-2 rounded-full shadow-lg hover:bg-blue-700 z-10"
      >
        💬 Chat
      </button>
    );
  }

  return (
    <div className="w-80 bg-white border-l flex flex-col h-full">
      <div className="px-4 py-3 border-b flex justify-between items-center">
        <h3 className="font-semibold">Chat</h3>
        <button onClick={() => setIsOpen(false)} className="text-gray-400 hover:text-gray-600">
          ✕
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.map((msg) => {
          const isOwn = String(msg.senderId) === String(currentUserId);
          return (
            <div key={msg.id || msg.timestamp} className={`${isOwn ? 'text-right' : ''}`}>
              <div
                className={`inline-block max-w-[90%] px-3 py-2 rounded-lg text-sm ${
                  isOwn ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-800'
                }`}
              >
                {!isOwn && (
                  <div className="text-xs font-medium mb-0.5 opacity-70">{msg.senderName}</div>
                )}
                {msg.message}
              </div>
              <div className="text-xs text-gray-400 mt-0.5">
                {new Date(msg.timestamp).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={handleSend} className="p-3 border-t flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type a message..."
          className="flex-1 border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <button
          type="submit"
          className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700"
        >
          Send
        </button>
      </form>
    </div>
  );
}
