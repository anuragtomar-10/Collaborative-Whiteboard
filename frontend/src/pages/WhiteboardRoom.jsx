import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import jsPDF from 'jspdf';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';
import TopBar from '../components/TopBar';
import Toolbar from '../components/Toolbar';
import Canvas from '../components/Canvas';
import ChatPanel from '../components/ChatPanel';
import { createExportCanvas } from '../utils/canvas';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

export default function WhiteboardRoom() {
  const { roomId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [boardName, setBoardName] = useState('');
  const [strokes, setStrokes] = useState([]);
  const [users, setUsers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [connected, setConnected] = useState(false);
  const [chatOpen, setChatOpen] = useState(true);
  const [error, setError] = useState('');

  // Drawing tool state
  const [tool, setTool] = useState('pencil');
  const [color, setColor] = useState('#000000');
  const [strokeWidth, setStrokeWidth] = useState(3);

  // Other users' cursors
  const [cursors, setCursors] = useState({});

  const socketRef = useRef(null);
  const canvasContainerRef = useRef(null);

  // Load board data from REST API, then connect Socket.IO
  useEffect(() => {
    let socket;
    let cancelled = false;

    async function init() {
      try {
        const board = await apiRequest(`/whiteboards/${roomId}`);
        if (cancelled) return;

        setBoardName(board.name);
        setStrokes(board.strokes);
        setMessages(board.messages || []);

        socket = io(SOCKET_URL, {
          auth: { token: localStorage.getItem('token'), userName: user.name },
          reconnection: true,
        });

        if (cancelled) {
          socket.disconnect();
          return;
        }

        socketRef.current = socket;

        socket.on('connect', () => {
          setConnected(true);
          socket.emit('join-room', { roomId });
        });

        socket.on('disconnect', () => setConnected(false));

        socket.on('board-state', ({ strokes: s, users: u }) => {
          setStrokes(s);
          setUsers(u);
        });

        socket.on('user-joined', ({ users: u }) => setUsers(u));
        socket.on('user-left', ({ users: u, socketId: leftId }) => {
          setUsers(u);
          if (leftId) {
            setCursors((prev) => {
              const next = { ...prev };
              delete next[leftId];
              return next;
            });
          }
        });

        socket.on('draw-stroke', (stroke) => {
          setStrokes((prev) => [...prev, stroke]);
        });

        socket.on('board-update', ({ strokes: s }) => setStrokes(s));

        socket.on('cursor-move', ({ socketId, x, y, name, color: c }) => {
          setCursors((prev) => ({ ...prev, [socketId]: { x, y, name, color: c } }));
        });

        socket.on('chat-message', (msg) => {
          setMessages((prev) => [...prev, msg]);
        });

        socket.on('error', ({ message }) => setError(message));
      } catch (err) {
        if (!cancelled) setError(err.message);
      }
    }

    init();

    return () => {
      cancelled = true;
      socket?.removeAllListeners();
      socket?.emit('leave-room');
      socket?.disconnect();
      socketRef.current = null;
    };
  }, [roomId, user.name]);

  const handleUndo = () => socketRef.current?.emit('undo');
  const handleRedo = () => socketRef.current?.emit('redo');

  const handleSendChat = (message) => {
    socketRef.current?.emit('chat-message', { message });
  };

  const handleLeave = () => {
    socketRef.current?.emit('leave-room');
    navigate('/dashboard');
  };

  // Export helpers — find the canvas element
  const getCanvasElement = () =>
    canvasContainerRef.current?.querySelector('canvas');

  const handleExportPNG = () => {
    const canvas = getCanvasElement();
    if (!canvas) return;
    const exportCanvas = createExportCanvas(canvas, strokes);
    const link = document.createElement('a');
    link.download = `${boardName || 'whiteboard'}.png`;
    link.href = exportCanvas.toDataURL('image/png');
    link.click();
  };

  const handleExportPDF = () => {
    const canvas = getCanvasElement();
    if (!canvas) return;
    const exportCanvas = createExportCanvas(canvas, strokes);
    const imgData = exportCanvas.toDataURL('image/png');
    const pdf = new jsPDF({
      orientation: exportCanvas.width > exportCanvas.height ? 'landscape' : 'portrait',
      unit: 'px',
      format: [exportCanvas.width, exportCanvas.height],
    });
    pdf.addImage(imgData, 'PNG', 0, 0, exportCanvas.width, exportCanvas.height);
    pdf.save(`${boardName || 'whiteboard'}.pdf`);
  };

  if (error && !boardName) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-500 mb-4">{error}</p>
          <button onClick={() => navigate('/dashboard')} className="text-blue-600 hover:underline">
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col">
      <TopBar
        boardName={boardName}
        roomId={roomId}
        users={users}
        connected={connected}
        onExportPNG={handleExportPNG}
        onExportPDF={handleExportPDF}
        onLeave={handleLeave}
        userName={user.name}
      />

      <Toolbar
        tool={tool}
        setTool={setTool}
        color={color}
        setColor={setColor}
        strokeWidth={strokeWidth}
        setStrokeWidth={setStrokeWidth}
        onUndo={handleUndo}
        onRedo={handleRedo}
      />

      <div className="flex flex-1 overflow-hidden min-h-0" ref={canvasContainerRef}>
        <div className="flex-1 relative min-h-0">
          <Canvas
            strokes={strokes}
            setStrokes={setStrokes}
            tool={tool}
            color={color}
            strokeWidth={strokeWidth}
            onDrawStroke={(stroke) => socketRef.current?.emit('draw-stroke', stroke)}
            onCursorMove={(x, y) => socketRef.current?.emit('cursor-move', { x, y })}
            userId={user.id}
            userName={user.name}
          />

          {/* Remote cursors overlay */}
          {Object.entries(cursors).map(([id, c]) => (
            <div
              key={id}
              className="absolute pointer-events-none z-20 transition-all duration-75"
              style={{ left: c.x, top: c.y }}
            >
              <svg width="16" height="20" viewBox="0 0 16 20">
                <path d="M0 0 L0 16 L4 12 L7 19 L9 18 L6 11 L12 11 Z" fill={c.color} />
              </svg>
              <span
                className="text-xs px-1.5 py-0.5 rounded text-white ml-2"
                style={{ backgroundColor: c.color }}
              >
                {c.name}
              </span>
            </div>
          ))}
        </div>

        <ChatPanel
          messages={messages}
          onSend={handleSendChat}
          currentUserId={user.id}
          isOpen={chatOpen}
          setIsOpen={setChatOpen}
        />
      </div>
    </div>
  );
}
