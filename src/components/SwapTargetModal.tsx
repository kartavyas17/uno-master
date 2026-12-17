import React from 'react';
import { ArrowLeftRight, Bot, User } from 'lucide-react';
import { PublicPlayer } from '../../shared/types';

interface Props {
  opponents: PublicPlayer[];
  onSelect: (targetId: string) => void;
}

export const SwapTargetModal: React.FC<Props> = ({ opponents, onSelect }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="animate-[modalSpring_0.28s_ease-out_both] w-full max-w-md rounded-[2rem] border border-zinc-700 bg-[#12141e]/98 p-6 text-slate-100 shadow-2xl">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400">
          <ArrowLeftRight className="h-6 w-6" />
        </div>
        <h2 className="text-center font-serif text-2xl font-bold text-white">
          7 Played — Swap Hands!
        </h2>
        <p className="mt-1 text-center text-sm text-zinc-400">
          Pick any player to trade your entire hand with.
        </p>

        <div className="mt-5 flex max-h-72 flex-col gap-2.5 overflow-y-auto pr-1">
          {opponents.map((opp) => (
            <button
              key={opp.id}
              type="button"
              onClick={() => onSelect(opp.id)}
              className="flex items-center justify-between rounded-2xl border border-zinc-800 bg-zinc-900 px-4 py-3 text-left shadow-sm transition hover:border-amber-400/60 hover:bg-zinc-800"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-800 text-amber-400">
                  {opp.isBot ? <Bot className="h-4 w-4" /> : <User className="h-4 w-4" />}
                </div>
                <div>
                  <div className="font-bold text-white">{opp.name}</div>
                  <div className="text-xs text-zinc-400">{opp.isBot ? 'AI Bot' : 'Online Player'}</div>
                </div>
              </div>
              <div className="rounded-full bg-amber-500/15 px-3 py-1 text-xs font-extrabold text-amber-300">
                {opp.cardCount} {opp.cardCount === 1 ? 'card' : 'cards'}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
