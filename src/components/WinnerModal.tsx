import React from 'react';
import { Crown, RotateCcw, Settings2, Trophy } from 'lucide-react';
import { PublicPlayer } from '../../shared/types';

interface Props {
  winner: PublicPlayer | null;
  winReason: string | null;
  players: PublicPlayer[];
  isHost: boolean;
  onPlayAgain: () => void;
  onBackToLobby: () => void;
}

export const WinnerModal: React.FC<Props> = ({
  winner,
  winReason,
  players,
  isHost,
  onPlayAgain,
  onBackToLobby,
}) => {
  const sorted = [...players].sort((a, b) => {
    const pa = a.finishedPlace ?? (a.eliminated ? 999 : 500);
    const pb = b.finishedPlace ?? (b.eliminated ? 999 : 500);
    if (pa !== pb) return pa - pb;
    return b.wins - a.wins || a.cardCount - b.cardCount;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="animate-[modalSpring_0.3s_ease-out_both] w-full max-w-lg rounded-[2rem] border border-zinc-700 bg-[#12141e]/98 p-7 text-slate-100 shadow-2xl">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-300 to-amber-500 text-zinc-950 shadow-lg shadow-amber-500/25">
          <Trophy className="h-8 w-8" />
        </div>

        <h2 className="mt-4 text-center font-serif text-3xl font-bold text-white">
          {winner ? `${winner.name} Wins!` : 'Match Finished'}
        </h2>
        {winReason && (
          <p className="mt-1 text-center text-sm font-semibold text-amber-400">{winReason}</p>
        )}

        <div className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900/90 p-4">
          <div className="mb-2 text-xs font-extrabold uppercase tracking-wider text-zinc-400">
            Match Podium & Scoreboard
          </div>
          <div className="max-h-52 space-y-2 overflow-y-auto pr-1">
            {sorted.map((p, idx) => (
              <div
                key={p.id}
                className={`flex items-center justify-between rounded-xl px-3 py-2 ${
                  p.finishedPlace === 1 || p.id === winner?.id
                    ? 'bg-amber-500/15 ring-1 ring-amber-400/50'
                    : 'bg-zinc-950/70'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span className="w-6 text-xs font-extrabold text-amber-400">
                    {p.eliminated ? 'KO' : `#${p.finishedPlace ?? idx + 1}`}
                  </span>
                  {(p.finishedPlace === 1 || p.id === winner?.id) && (
                    <Crown className="h-4 w-4 text-amber-400" />
                  )}
                  <span className="font-bold text-white">{p.name}</span>
                  {p.finishedPlace && p.finishedPlace > 1 && (
                    <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] font-bold text-zinc-300">
                      #{p.finishedPlace} Place
                    </span>
                  )}
                  {p.eliminated && (
                    <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-bold text-rose-300">
                      KO
                    </span>
                  )}
                </div>
                <div className="text-xs font-extrabold text-zinc-300">
                  {p.wins} {p.wins === 1 ? 'win' : 'wins'}
                </div>
              </div>
            ))}
          </div>
        </div>

        {isHost ? (
          <div className="mt-6 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onBackToLobby}
              className="flex items-center justify-center gap-2 rounded-2xl border border-zinc-700 bg-zinc-900 py-3 text-sm font-bold text-zinc-200 transition hover:bg-zinc-800"
            >
              <Settings2 className="h-4 w-4" />
              Lobby Settings
            </button>
            <button
              type="button"
              onClick={onPlayAgain}
              className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-500 py-3 text-sm font-extrabold text-zinc-950 shadow-lg shadow-amber-500/20 transition hover:brightness-105"
            >
              <RotateCcw className="h-4 w-4" />
              Play Again
            </button>
          </div>
        ) : (
          <p className="mt-5 text-center text-xs font-semibold text-zinc-400">
            Waiting for the room host to deal the next round…
          </p>
        )}
      </div>
    </div>
  );
};
