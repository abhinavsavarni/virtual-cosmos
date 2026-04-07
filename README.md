# Cosmos

Cosmos is a 2D virtual environment where users move around a shared space and automatically connect to chat when they enter each other's proximity radius. As users move apart, the chat disconnects to mimic real-world spatial conversation.

## Stack

- Frontend: React, Vite, PixiJS, Tailwind CSS, Socket.IO Client
- Backend: Node.js, Express, Socket.IO, MongoDB with Mongoose

## Features

- Real-time multiplayer presence in a 2D PixiJS-rendered world
- Keyboard movement with `WASD` or arrow keys
- Proximity-based connection logic
- Auto-enabled chat when nearby users are inside the active radius
- Automatic disconnect when users move apart
- MongoDB-backed session persistence when `MONGO_URI` is configured

## Project Structure

```text
.
├── client/     # React + Vite frontend
├── server/     # Express + Socket.IO backend
├── .env.example
└── README.md
```

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

```bash
cp .env.example .env
```

Set `MONGO_URI` if you want MongoDB persistence. If you leave it empty, the app still runs using in-memory storage for active sessions.

### 3. Run the app

```bash
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:3001`

## How It Works

1. Each connected socket gets a user identity and spawn position.
2. The frontend sends live movement updates as users navigate the world.
3. The backend recalculates distances between players after each movement.
4. If users form a nearby cluster inside the configured `PROXIMITY_RADIUS`, their sockets join a shared temporary chat room.
5. Messages are delivered only to currently connected nearby users.

## Socket Events

### Client to Server

- `user:join`
- `user:move`
- `chat:message`

### Server to Client

- `presence:state`
- `users:update`
- `proximity:update`
- `chat:history`
- `chat:message`

## Notes

- The current chat model uses a room key derived from the active nearby participant ids in each live proximity cluster.
- When a user has no nearby participants, the chat panel is disabled.
- Session data is stored in MongoDB only when `MONGO_URI` is provided.
