import { useState } from 'react';
import type { ChatMessage, RemoteUser } from '../types';

type ChatPanelProps = {
  connectedUsers: RemoteUser[];
  messages: ChatMessage[];
  onSend: (text: string) => void;
};

export const ChatPanel = ({ connectedUsers, messages, onSend }: ChatPanelProps) => {
  const [draft, setDraft] = useState('');

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) {
      return;
    }
    onSend(trimmed);
    setDraft('');
  };

  return (
    <section className="flex h-full min-h-[420px] flex-col rounded-[28px] border border-white/10 bg-white/5 p-5 backdrop-blur">
      <div className="mb-4">
        <p className="text-xs uppercase tracking-[0.35em] text-sky-200/70">Nearby channel</p>
        <h2 className="mt-2 text-xl font-semibold text-white">
          {connectedUsers.map((user) => user.name).join(', ')}
        </h2>
        <p className="mt-1 text-sm text-slate-300">
          Messaging stays active only while you remain inside the proximity radius.
        </p>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto rounded-2xl border border-white/10 bg-slate-950/30 p-4">
        {messages.length === 0 ? (
          <p className="text-sm text-slate-400">No messages yet. Say hello while the connection is live.</p>
        ) : (
          messages.map((message) => (
            <article key={message.id} className="rounded-2xl bg-white/5 p-3">
              <div className="flex items-center justify-between gap-3">
                <span className="font-medium text-sky-200">{message.senderName}</span>
                <span className="text-xs text-slate-400">
                  {new Date(message.createdAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
              <p className="mt-2 text-sm leading-6 text-slate-100">{message.text}</p>
            </article>
          ))
        )}
      </div>

      <form className="mt-4 flex gap-3" onSubmit={handleSubmit}>
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          className="flex-1 rounded-2xl border border-white/10 bg-slate-950/50 px-4 py-3 text-sm text-white outline-none ring-0 placeholder:text-slate-500 focus:border-sky-300"
          placeholder="Send a message to everyone nearby"
        />
        <button
          type="submit"
          className="rounded-2xl bg-sky-300 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-sky-200"
        >
          Send
        </button>
      </form>
    </section>
  );
};
