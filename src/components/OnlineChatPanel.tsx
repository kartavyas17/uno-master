import React, { useEffect, useRef, useState } from 'react';
import { MessageCircle, Send } from 'lucide-react';
import { ChatMessage } from '../../shared/types';
import { avatarEmoji } from './LobbyScreen';

interface Props {
  messages: ChatMessage[];
  myId: string;
  onSend: (text: string) => void;
  compact?: boolean;
}

export const OnlineChatPanel: React.FC<Props> = ({ messages, myId, onSend, compact = false }) => {
  const [text, setText] = useState('');
  const listRef = useRef<HTMLDivElement | null>(null);
  const lastTouchSendRef = useRef(0);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages.length]);

  const sendNow = () => {
    const clean = text.trim();
    if (!clean) return;
    onSend(clean);
    setText('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendNow();
  };

  return (
    <div className="flex max-h-full min-h-0 flex-col rounded-2xl border border-zinc-800 bg-zinc-950/95 text-slate-100">
      <div className="flex shrink-0 items-center justify-between border-b border-zinc-800 px-3.5 py-2">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-400">
          <MessageCircle className="h-3.5 w-3.5" />
          Live Table Chat
        </div>
        <span className="pr-5 text-[10px] font-semibold text-zinc-500">{messages.length} msgs</span>
      </div>

      <div
        ref={listRef}
        className={`min-h-0 flex-1 space-y-2 overflow-y-auto px-3 py-2 text-xs ${
          compact ? 'max-h-40 sm:max-h-52' : 'max-h-60'
        }`}
      >
        {messages.length === 0 ? (
          <div className="py-5 text-center text-[11px] text-zinc-500">
            No messages yet — say hi to the table!
          </div>
        ) : (
          messages.map((m) => {
            if (m.isSystem) {
              return (
                <div
                  key={m.id}
                  className="rounded-xl border border-amber-500/20 bg-amber-500/10 px-2.5 py-1.5 text-center text-[11px] font-semibold text-amber-300"
                >
                  {m.text}
                </div>
              );
            }
            const isMine = m.playerId === myId;
            return (
              <div key={m.id} className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                <span className="mb-0.5 text-[10px] font-bold text-zinc-400">
                  {isMine ? 'You' : `${avatarEmoji(m.avatar)} ${m.playerName}`}
                </span>
                <div
                  className={`max-w-[85%] break-words rounded-2xl px-3 py-1.5 text-xs ${
                    isMine
                      ? 'bg-amber-500 font-semibold text-zinc-950'
                      : 'border border-zinc-800 bg-zinc-900 text-slate-100'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            );
          })
        )}
      </div>

      <form onSubmit={handleSubmit} className="flex shrink-0 items-center gap-1.5 border-t border-zinc-800 p-2">
        <input
          type="text"
          maxLength={160}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type a message…"
          className="min-w-0 flex-1 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-white placeholder-zinc-500 outline-none focus:border-amber-400"
        />
        <button
          type="button"
          disabled={!text.trim()}
          onMouseDown={(e) => e.preventDefault()}
          onTouchEnd={(e) => {
            if (!text.trim()) return;
            e.preventDefault();
            e.stopPropagation();
            lastTouchSendRef.current = Date.now();
            sendNow();
          }}
          onClick={(e) => {
            e.stopPropagation();
            if (Date.now() - lastTouchSendRef.current < 400) return;
            sendNow();
          }}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-zinc-950 transition hover:bg-amber-400 active:scale-95 disabled:opacity-40"
          aria-label="Send message"
        >
          <Send className="h-3.5 w-3.5" />
        </button>
      </form>
    </div>
  );
};
