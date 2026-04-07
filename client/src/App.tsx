import { useEffect, useMemo, useRef, useState } from 'react';
import { ChatPanel } from './components/ChatPanel';
import { CosmosStage } from './components/CosmosStage';
import { Hud } from './components/Hud';
import { buildDisplayName, pickAvatarColor } from './lib/avatar';
import { socket } from './lib/socket';
import type { ChatMessage, ConnectionChangePayload, PresencePayload, RemoteUser } from './types';

const WORLD_WIDTH = 960;
const WORLD_HEIGHT = 640;

function App() {
  const nameRef = useRef(buildDisplayName());
  const colorRef = useRef(pickAvatarColor(nameRef.current));
  const [selfId, setSelfId] = useState<string | null>(null);
  const [users, setUsers] = useState<RemoteUser[]>([]);
  const [connectedUserIds, setConnectedUserIds] = useState<string[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [proximityRadius, setProximityRadius] = useState(140);

  useEffect(() => {
    const handlePresence = (payload: PresencePayload) => {
      setSelfId(payload.selfId);
      setUsers(payload.users);
      setProximityRadius(payload.proximityRadius);
    };

    const handleUsers = (payload: { users: RemoteUser[] }) => {
      setUsers(payload.users);
    };

    const handleConnections = (payload: ConnectionChangePayload) => {
      setConnectedUserIds(payload.connectedUserIds);
      setMessages((current) => (payload.connectedUserIds.length === 0 ? [] : current));
    };

    const handleHistory = (payload: { messages: ChatMessage[] }) => {
      setMessages(payload.messages);
    };

    const handleMessage = (payload: { message: ChatMessage }) => {
      setMessages((current) => [...current, payload.message]);
    };

    socket.on('presence:state', handlePresence);
    socket.on('users:update', handleUsers);
    socket.on('proximity:update', handleConnections);
    socket.on('chat:history', handleHistory);
    socket.on('chat:message', handleMessage);
    socket.connect();
    socket.emit('user:join', {
      name: nameRef.current,
      color: colorRef.current,
    });

    return () => {
      socket.off('presence:state', handlePresence);
      socket.off('users:update', handleUsers);
      socket.off('proximity:update', handleConnections);
      socket.off('chat:history', handleHistory);
      socket.off('chat:message', handleMessage);
      socket.disconnect();
    };
  }, []);

  useEffect(() => {
    const activeKeys = new Set<string>();
    let frameId = 0;

    const syncMovement = () => {
      const currentUser = users.find((user) => user.id === selfId);
      if (!currentUser) {
        frameId = window.requestAnimationFrame(syncMovement);
        return;
      }

      let nextX = currentUser.position.x;
      let nextY = currentUser.position.y;
      const speed = 3.5;

      if (activeKeys.has('arrowup') || activeKeys.has('w')) nextY -= speed;
      if (activeKeys.has('arrowdown') || activeKeys.has('s')) nextY += speed;
      if (activeKeys.has('arrowleft') || activeKeys.has('a')) nextX -= speed;
      if (activeKeys.has('arrowright') || activeKeys.has('d')) nextX += speed;

      nextX = Math.max(28, Math.min(WORLD_WIDTH - 28, nextX));
      nextY = Math.max(28, Math.min(WORLD_HEIGHT - 28, nextY));

      if (nextX !== currentUser.position.x || nextY !== currentUser.position.y) {
        socket.emit('user:move', { x: nextX, y: nextY });
      }

      frameId = window.requestAnimationFrame(syncMovement);
    };

    const onKeyDown = (event: KeyboardEvent) => {
      activeKeys.add(event.key.toLowerCase());
      if (event.key.startsWith('Arrow')) {
        event.preventDefault();
      }
    };

    const onKeyUp = (event: KeyboardEvent) => {
      activeKeys.delete(event.key.toLowerCase());
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    frameId = window.requestAnimationFrame(syncMovement);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.cancelAnimationFrame(frameId);
    };
  }, [selfId, users]);

  const connectedUsers = useMemo(
    () => users.filter((user) => connectedUserIds.includes(user.id)),
    [connectedUserIds, users],
  );

  const canChat = connectedUsers.length > 0;

  const sendMessage = (text: string) => {
    socket.emit('chat:message', { text });
  };

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(125,211,252,0.18),_transparent_30%),linear-gradient(180deg,_#020617_0%,_#07111f_100%)] px-4 py-8 text-white md:px-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-6">
        <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.45em] text-sky-200/70">Cosmos</p>
            <h1 className="mt-3 text-4xl font-semibold leading-tight md:text-5xl">
              Move through space. Talk when you’re close.
            </h1>
            <p className="mt-3 max-w-2xl text-base text-slate-300">
              Use WASD or arrow keys to explore the room. Proximity opens live conversation automatically.
            </p>
          </div>
          <div className="rounded-3xl border border-sky-200/10 bg-white/5 px-5 py-4 text-sm text-slate-200">
            <p className="font-medium text-sky-200">{nameRef.current}</p>
            <p className="mt-1 text-slate-400">{canChat ? 'Connected nearby' : 'Searching for nearby explorers'}</p>
          </div>
        </header>

        <Hud totalUsers={users.length} connectedUsers={connectedUsers} proximityRadius={proximityRadius} />

        <section className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-4">
            <CosmosStage
              selfId={selfId}
              users={users}
              connectedUserIds={connectedUserIds}
              proximityRadius={proximityRadius}
              width={WORLD_WIDTH}
              height={WORLD_HEIGHT}
            />
            <div className="rounded-[24px] border border-white/10 bg-white/5 p-4 text-sm text-slate-300">
              <span className="font-semibold text-sky-200">Controls:</span> <code>WASD</code> or arrow keys to move.
              Chat activates when another user enters your radius.
            </div>
          </div>

          {canChat ? (
            <ChatPanel connectedUsers={connectedUsers} messages={messages} onSend={sendMessage} />
          ) : (
            <section className="flex min-h-[420px] flex-col justify-between rounded-[28px] border border-dashed border-white/10 bg-white/5 p-6">
              <div>
                <p className="text-xs uppercase tracking-[0.35em] text-sky-200/70">Chat offline</p>
                <h2 className="mt-3 text-2xl font-semibold text-white">No one is close enough yet.</h2>
                <p className="mt-3 text-sm leading-6 text-slate-300">
                  Walk toward another explorer to automatically create a shared voice-less chat room.
                </p>
              </div>
              <div className="rounded-3xl border border-white/10 bg-slate-950/40 p-4 text-sm text-slate-300">
                Nearby explorers will appear here as soon as your circles overlap inside the active radius.
              </div>
            </section>
          )}
        </section>
      </div>
    </main>
  );
}

export default App;
