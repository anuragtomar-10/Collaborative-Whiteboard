# Real-Time Collaborative Whiteboard

A simple MERN stack app where authenticated users create/join whiteboard rooms, draw together in real time, chat, undo/redo, and export as PNG/PDF.

Built to be **easy to read and explain in interviews**.

---

## Tech Stack

| Layer | Technology | Why |
|-------|-----------|-----|
| Frontend | React + Vite | Component-based UI, fast dev server |
| Canvas | HTML5 Canvas API | Draw strokes directly on a `<canvas>` |
| Styling | Tailwind CSS | Utility classes, no separate CSS files |
| Real-time | Socket.IO | WebSocket wrapper for live sync |
| Backend | Node.js + Express | REST API for auth & board CRUD |
| Database | MongoDB + Mongoose | Store users, strokes, chat messages |
| Auth | JWT + bcrypt | Stateless login, hashed passwords |

---

## Project Structure

```
RealTime Collaborative WhiteBoard/
├── backend/
│   ├── server.js              ← Entry point (Express + Socket.IO)
│   ├── config/db.js           ← MongoDB connection
│   ├── models/                ← Mongoose schemas (User, Whiteboard, ChatMessage)
│   ├── routes/                ← REST endpoints (auth, whiteboards)
│   ├── middleware/auth.js     ← JWT verification for REST routes
│   └── socket/index.js        ← All real-time events (draw, chat, cursors)
│
└── frontend/
    └── src/
        ├── context/AuthContext.jsx   ← Global auth state
        ├── pages/                    ← Login, Register, Dashboard, WhiteboardRoom
        ├── components/               ← Canvas, Toolbar, ChatPanel, TopBar
        └── utils/                      ← API helper, canvas drawing helpers
```

---

## How It Works (Interview Explanation)

### 1. Authentication Flow

```
Register/Login → Server validates → bcrypt checks password
→ Server returns JWT token → Frontend stores in localStorage
→ Every API request sends: Authorization: Bearer <token>
→ Socket.IO also sends token on connect
```

**Key files:** `backend/routes/auth.js`, `backend/middleware/auth.js`, `frontend/src/context/AuthContext.jsx`

### 2. Creating / Joining a Board

```
Dashboard → POST /api/whiteboards → Server generates roomId (e.g. "A3F9K2")
→ Saved in MongoDB → User navigates to /board/A3F9K2
→ GET /api/whiteboards/:roomId loads saved strokes + chat history
→ Socket.IO connects and emits "join-room"
```

**Key files:** `backend/routes/whiteboard.js`, `frontend/src/pages/Dashboard.jsx`

### 3. Real-Time Drawing (The Core Concept)

This is the most important part to explain:

```
User draws on canvas → Each mouse movement collects points
→ On mouse-up, a "stroke" object is created:
   { id, points: [{x,y}, ...], color, width, tool, userId }

→ Client adds stroke locally (instant feedback)
→ Client emits "draw-stroke" via Socket.IO
→ Server saves stroke to MongoDB
→ Server broadcasts to OTHER users in the same room
→ Other clients receive stroke and redraw canvas
```

**Why strokes, not pixels?**
- Storing individual pixel changes would be huge
- Strokes are small JSON objects — easy to save, sync, undo

**Key files:** `frontend/src/components/Canvas.jsx`, `backend/socket/index.js`

### 4. Undo / Redo

Simple approach using a history index:

```
All strokes stored in array: [stroke1, stroke2, stroke3, stroke4]
historyIndex: 3  (all 4 visible)

UNDO → historyIndex becomes 2 → only stroke1-3 shown
REDO → historyIndex becomes 3 → stroke4 reappears

New stroke after undo → removes future strokes (standard undo behavior)
Server broadcasts full updated stroke list to all users
```

**Key file:** `backend/socket/index.js` (undo/redo handlers)

### 5. Persistence

- Every stroke is saved to MongoDB when drawn
- When user reopens a board, REST API returns all active strokes
- Canvas redraws from stroke data — work is never lost

### 6. Live Cursors & User Count

```
Mouse move → emit "cursor-move" with {x, y}
→ Server relays to other users in room
→ Each user gets a colored cursor + name label

Join/leave events update the user list in real time
```

### 7. Chat

```
User sends message → Socket.IO "chat-message" event
→ Server saves to MongoDB (last 50 loaded on join)
→ Broadcast to all users in room
```

### 8. Export

- **PNG:** `canvas.toDataURL('image/png')` → download link
- **PDF:** Same canvas image → jsPDF library → save as PDF

---

## Setup Instructions

### Prerequisites

- [Node.js](https://nodejs.org/) (v18+)
- [MongoDB](https://www.mongodb.com/try/download/community) running locally

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env        # Edit JWT_SECRET if you want
npm run dev                  # Runs on http://localhost:5000
```

### 2. Frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev                  # Runs on http://localhost:5173
```

### 3. Open the App

Go to **http://localhost:5173** → Register → Create a board → Open same room code in another browser/tab to test collaboration.

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Login, get JWT |
| GET | `/api/auth/me` | Get current user |
| POST | `/api/whiteboards` | Create board |
| GET | `/api/whiteboards` | List your boards |
| GET | `/api/whiteboards/:roomId` | Get board state |

## Socket.IO Events

| Event | Direction | Purpose |
|-------|-----------|---------|
| `join-room` | Client → Server | Enter a board room |
| `board-state` | Server → Client | Full stroke list on join |
| `draw-stroke` | Client ↔ Server | Sync a drawing stroke |
| `undo` / `redo` | Client → Server | History navigation |
| `board-update` | Server → All | Full redraw after undo/redo |
| `cursor-move` | Client ↔ Server | Live cursor positions |
| `chat-message` | Client ↔ Server | Chat messages |
| `user-joined` / `user-left` | Server → All | Presence updates |

---

## Database Schema

**User:** name, email, passwordHash

**Whiteboard:** roomId, name, ownerId, strokes[], historyIndex

**ChatMessage:** roomId, senderId, senderName, message, timestamp

---

## Interview Talking Points

1. **"How does real-time sync work?"**
   → Socket.IO rooms isolate traffic per board. Drawing events broadcast only to users in that room.

2. **"How do you handle conflicts when two users draw at once?"**
   → Each stroke is independent with a unique ID. Both strokes are appended — no conflict because we use operation-based storage, not pixel locking.

3. **"Why JWT?"**
   → Stateless auth — server doesn't store sessions. Token in header proves identity for both REST and WebSocket.

4. **"How is data persisted?"**
   → Strokes saved to MongoDB on every draw action. Reloading the page fetches all strokes via REST, then Socket.IO takes over for live updates.

5. **"What would you improve?"**
   → Throttle cursor events, compress stroke points, add room permissions, optimistic UI with conflict resolution, Redis for scaling Socket.IO across servers.
