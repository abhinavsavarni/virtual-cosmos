import type { RemoteUser } from '../types';

type HudProps = {
  totalUsers: number;
  connectedUsers: RemoteUser[];
  proximityRadius: number;
};

export const Hud = ({ totalUsers, connectedUsers, proximityRadius }: HudProps) => (
  <section className="grid gap-4 rounded-[28px] border border-white/10 bg-white/5 p-5 backdrop-blur md:grid-cols-3">
    <div>
      <p className="text-xs uppercase tracking-[0.35em] text-sky-200/70">Population</p>
      <p className="mt-2 text-3xl font-semibold text-white">{totalUsers}</p>
      <p className="mt-2 text-sm text-slate-300">Live explorers rendered in the cosmos.</p>
    </div>
    <div>
      <p className="text-xs uppercase tracking-[0.35em] text-sky-200/70">Connections</p>
      <p className="mt-2 text-3xl font-semibold text-white">{connectedUsers.length}</p>
      <p className="mt-2 text-sm text-slate-300">
        {connectedUsers.length > 0
          ? connectedUsers.map((user) => user.name).join(', ')
          : 'Move closer to someone to open a chat.'}
      </p>
    </div>
    <div>
      <p className="text-xs uppercase tracking-[0.35em] text-sky-200/70">Radius</p>
      <p className="mt-2 text-3xl font-semibold text-white">{proximityRadius}px</p>
      <p className="mt-2 text-sm text-slate-300">Proximity threshold for chat activation.</p>
    </div>
  </section>
);
