import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { Server } from 'socket.io';
import { config } from './config';
import { connectDatabase } from './db/connect';
import { SessionModel } from './db/session.model';
import { distanceBetween } from './lib/geometry';
import { buildRoomId } from './lib/room';
import type { ChatMessage, Position, UserState } from './types';

const app = express();
app.use(cors({ origin: config.clientUrl }));
app.use(express.json());

app.get('/health', (_request, response) => {
  response.json({ ok: true });
});

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: config.clientUrl,
  },
});

const users = new Map<string, UserState>();
const roomMessages = new Map<string, ChatMessage[]>();
const userRooms = new Map<string, string>();
let databaseEnabled = false;

const serializeUsers = () => Array.from(users.values());

const randomPosition = (): Position => ({
  x: Math.floor(Math.random() * (config.worldWidth - 80)) + 40,
  y: Math.floor(Math.random() * (config.worldHeight - 80)) + 40,
});

const saveSession = async (user: UserState) => {
  if (!databaseEnabled) {
    return;
  }

  await SessionModel.findOneAndUpdate(
    { socketId: user.id },
    {
      socketId: user.id,
      userId: user.id,
      name: user.name,
      color: user.color,
      position: user.position,
      activeConnections: user.activeConnections,
    },
    { upsert: true, new: true },
  );
};

const removeSession = async (socketId: string) => {
  if (!databaseEnabled) {
    return;
  }

  await SessionModel.deleteOne({ socketId });
};

const emitUsersUpdate = () => {
  io.emit('users:update', { users: serializeUsers() });
};

const getConnectedComponents = (adjacency: Map<string, Set<string>>) => {
  const visited = new Set<string>();
  const components: string[][] = [];

  adjacency.forEach((_, userId) => {
    if (visited.has(userId)) {
      return;
    }

    const stack = [userId];
    const component: string[] = [];

    while (stack.length > 0) {
      const current = stack.pop()!;
      if (visited.has(current)) {
        continue;
      }

      visited.add(current);
      component.push(current);

      adjacency.get(current)?.forEach((neighbor) => {
        if (!visited.has(neighbor)) {
          stack.push(neighbor);
        }
      });
    }

    components.push(component.sort());
  });

  return components;
};

const syncProximity = async () => {
  const entries = Array.from(users.entries());
  const adjacency = new Map<string, Set<string>>();

  entries.forEach(([socketId, user]) => {
    user.activeConnections = [];
    adjacency.set(socketId, new Set());
  });

  for (let firstIndex = 0; firstIndex < entries.length; firstIndex += 1) {
    for (let secondIndex = firstIndex + 1; secondIndex < entries.length; secondIndex += 1) {
      const [firstId, firstUser] = entries[firstIndex];
      const [secondId, secondUser] = entries[secondIndex];

      const isClose = distanceBetween(firstUser.position, secondUser.position) < config.proximityRadius;

      if (isClose) {
        adjacency.get(firstId)?.add(secondId);
        adjacency.get(secondId)?.add(firstId);
      }
    }
  }

  const components = getConnectedComponents(adjacency);
  const componentRoomLookup = new Map<string, string>();

  components.forEach((component) => {
    const roomId = component.length > 1 ? `cosmos:${buildRoomId(component)}` : '';

    component.forEach((socketId) => {
      const user = users.get(socketId);
      if (!user) {
        return;
      }

      user.activeConnections = component.filter((memberId) => memberId !== socketId);
      componentRoomLookup.set(socketId, roomId);
    });
  });

  await Promise.all(
    entries.map(async ([socketId, user]) => {
      const nextRoomId = componentRoomLookup.get(socketId) ?? '';
      const previousRoomId = userRooms.get(socketId);

      if (previousRoomId && previousRoomId !== nextRoomId) {
        await io.sockets.sockets.get(socketId)?.leave(previousRoomId);
      }

      if (nextRoomId) {
        await io.sockets.sockets.get(socketId)?.join(nextRoomId);
        userRooms.set(socketId, nextRoomId);
      } else {
        userRooms.delete(socketId);
      }
    }),
  );

  await Promise.all(entries.map(([, user]) => saveSession(user)));

  entries.forEach(([socketId, user]) => {
    io.to(socketId).emit('proximity:update', {
      connectedUserIds: user.activeConnections,
    });

    const roomId = componentRoomLookup.get(socketId) ?? '';
    io.to(socketId).emit('chat:history', {
      messages: roomId ? roomMessages.get(roomId) ?? [] : [],
    });
  });
};

io.on('connection', (socket) => {
  socket.on('user:join', async (payload: { name: string; color: string }) => {
    const user: UserState = {
      id: socket.id,
      name: payload.name,
      color: payload.color,
      position: randomPosition(),
      activeConnections: [],
    };

    users.set(socket.id, user);
    await saveSession(user);

    socket.emit('presence:state', {
      selfId: socket.id,
      users: serializeUsers(),
      proximityRadius: config.proximityRadius,
    });

    emitUsersUpdate();
    await syncProximity();
  });

  socket.on('user:move', async (position: Position) => {
    const user = users.get(socket.id);
    if (!user) {
      return;
    }

    user.position = {
      x: Math.max(20, Math.min(config.worldWidth - 20, position.x)),
      y: Math.max(20, Math.min(config.worldHeight - 20, position.y)),
    };

    await saveSession(user);
    emitUsersUpdate();
    await syncProximity();
  });

  socket.on('chat:message', (payload: { text: string }) => {
    const user = users.get(socket.id);
    const roomId = userRooms.get(socket.id);
    const text = payload.text.trim();

    if (!user || !roomId || !text) {
      return;
    }

    const message: ChatMessage = {
      id: randomUUID(),
      roomId,
      senderId: socket.id,
      senderName: user.name,
      text,
      createdAt: new Date().toISOString(),
    };

    const nextMessages = [...(roomMessages.get(roomId) ?? []), message].slice(-50);
    roomMessages.set(roomId, nextMessages);
    io.to(roomId).emit('chat:message', { message });
  });

  socket.on('disconnect', async () => {
    users.delete(socket.id);
    userRooms.delete(socket.id);
    await removeSession(socket.id);
    emitUsersUpdate();
    await syncProximity();
  });
});

const start = async () => {
  try {
    databaseEnabled = await connectDatabase();
    httpServer.listen(config.port, () => {
      console.log(`Cosmos server listening on http://localhost:${config.port}`);
      console.log(`MongoDB ${databaseEnabled ? 'connected' : 'disabled (MONGO_URI not provided)'}`);
    });
  } catch (error) {
    console.error('Failed to start Cosmos server', error);
    process.exit(1);
  }
};

void start();
