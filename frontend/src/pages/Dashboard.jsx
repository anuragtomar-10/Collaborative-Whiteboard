import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [boards, setBoards] = useState([]);
  const [boardName, setBoardName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    apiRequest('/whiteboards').then(setBoards).catch(console.error);
  }, []);

  const createBoard = async (e) => {
    e.preventDefault();
    if (!boardName.trim()) return;
    setLoading(true);
    setError('');
    try {
      const board = await apiRequest('/whiteboards', {
        method: 'POST',
        body: JSON.stringify({ name: boardName }),
      });
      navigate(`/board/${board.roomId}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const joinBoard = (e) => {
    e.preventDefault();
    if (!joinCode.trim()) {
      setError('Enter a room code');
      return;
    }
    navigate(`/board/${joinCode.trim().toUpperCase()}`);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm px-6 py-4 flex justify-between items-center">
        <h1 className="text-xl font-bold text-blue-600">CollabBoard</h1>
        <div className="flex items-center gap-4">
          <span className="text-sm text-gray-600">Hi, {user?.name}</span>
          <button onClick={logout} className="text-sm text-red-500 hover:underline">
            Logout
          </button>
        </div>
      </nav>

      <div className="max-w-4xl mx-auto p-6 space-y-8">
        {error && (
          <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm">{error}</div>
        )}

        <div className="grid md:grid-cols-2 gap-6">
          {/* Create Board */}
          <div className="bg-white rounded-xl shadow p-6">
            <h2 className="text-lg font-semibold mb-4">Create New Board</h2>
            <form onSubmit={createBoard} className="space-y-3">
              <input
                value={boardName}
                onChange={(e) => setBoardName(e.target.value)}
                placeholder="Board name"
                className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                Create Board
              </button>
            </form>
          </div>

          {/* Join Board */}
          <div className="bg-white rounded-xl shadow p-6">
            <h2 className="text-lg font-semibold mb-4">Join Existing Board</h2>
            <form onSubmit={joinBoard} className="space-y-3">
              <input
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="Room code (e.g. A3F9K2)"
                className="w-full border rounded-lg px-3 py-2 uppercase focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="submit"
                className="w-full bg-green-600 text-white py-2 rounded-lg hover:bg-green-700"
              >
                Join Board
              </button>
            </form>
          </div>
        </div>

        {/* My Boards */}
        {boards.length > 0 && (
          <div className="bg-white rounded-xl shadow p-6">
            <h2 className="text-lg font-semibold mb-4">Your Boards</h2>
            <div className="space-y-2">
              {boards.map((b) => (
                <button
                  key={b.roomId}
                  onClick={() => navigate(`/board/${b.roomId}`)}
                  className="w-full text-left p-3 border rounded-lg hover:bg-gray-50 flex justify-between"
                >
                  <span className="font-medium">{b.name}</span>
                  <span className="text-sm text-gray-400 font-mono">{b.roomId}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
