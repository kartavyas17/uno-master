import React from 'react';
import { Crown, LogOut, RotateCcw, Settings2, Trophy } from 'lucide-react';
import { PublicPlayer } from '../../shared/types';

interface Props {
  winner: PublicPlayer | null;
  winReason: string | null;
  players: PublicPlayer[];
  isHost: boolean;
  roomType: 'private' | 'random' | 'single';
  onPlayAgain: () => void;
  onBackToLobby: () => void;
  onLeaveRoom: () => void;
}

export const WinnerModal: React.FC<Props> = ({
  winner,
  winReason,
  players,
  isHost,
  roomType,
  onPlayAgain,
  onBackToLobby,
  onLeaveRoom,
}) => {
  const sorted = [...players].sort((a, b) => {
    const pa = a.finishedPlace ?? (a.eliminated ? 999 : 500);
    const pb = b.finishedPlace ?? (b.eliminated ? 999 : 500);
    if (pa !== pb) return pa - pb;
    return b.wins - a.wins || a.cardCount - b.cardCount;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2.5 sm:p-4">
      <div className="animate-[modalSpring_0.3s_ease-out_both] flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-[1.5rem] border border-zinc-700 bg-[#12141e]/98 p-4 text-slate-100 shadow-2xl sm:rounded-[2rem] sm:p-6">
        {/* Compact header so buttons always fit comfortably on short phone landscape screens */}
        <div className="flex shrink-0 items-center justify-center gap-3 sm:flex-col sm:gap-2">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-300 to-amber-500 text-zinc-950 shadow-lg shadow-amber-500/25 sm:h-14 sm:w-14">
            <Trophy className="h-5 w-5 sm:h-7 sm:w-7" />
          </div>
          <div className="text-left sm:text-center">
            <h2 className="font-serif text-xl font-bold leading-tight text-white sm:text-3xl">
              {winner ? `${winner.name} Wins!` : 'Match Finished'}
            </h2>
            {winReason && (
              <p className="mt-0.5 text-xs font-semibold text-amber-400 sm:text-sm">{winReason}</p>
            )}
          </div>
        </div>

        <div className="mt-3 flex min-h-0 flex-1 flex-col rounded-2xl border border-zinc-800 bg-zinc-900/90 p-3 sm:mt-5 sm:p-4">
          <div className="mb-1.5 shrink-0 text-[10px] font-extrabold uppercase tracking-wider text-zinc-400 sm:mb-2 sm:text-xs">
            Match Podium & Scoreboard
          </div>
          <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-1 sm:space-y-2">
            {sorted.map((p, idx) => (
              <div
                key={p.id}
                className={`flex items-center justify-between rounded-xl px-2.5 py-1.5 sm:px-3 sm:py-2 ${
                  p.finishedPlace === 1 || p.id === winner?.id
                    ? 'bg-amber-500/15 ring-1 ring-amber-400/50'
                    : 'bg-zinc-950/70'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="w-6 text-[11px] font-extrabold text-amber-400 sm:text-xs">
                    {p.eliminated ? 'KO' : `#${p.finishedPlace ?? idx + 1}`}
                  </span>
                  {(p.finishedPlace === 1 || p.id === winner?.id) && (
                    <Crown className="h-3.5 w-3.5 text-amber-400 sm:h-4 sm:w-4" />
                  )}
                  <span className="text-xs font-bold text-white sm:text-sm">{p.name}</span>
                  {p.finishedPlace && p.finishedPlace > 1 && (
                    <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[9px] font-bold text-zinc-300 sm:text-[10px]">
                      #{p.finishedPlace}
                    </span>
                  )}
                  {p.eliminated && (
                    <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[9px] font-bold text-rose-300 sm:text-[10px]">
                      KO
                    </span>
                  )}
                </div>
                <div className="text-[11px] font-extrabold text-zinc-300 sm:text-xs">
                  {p.wins} {p.wins === 1 ? 'win' : 'wins'}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Always-visible Action Footer (fits cleanly inside mobile landscape viewport) */}
        <div className="mt-3 shrink-0 sm:mt-5">
          {isHost ? (
            <div className="flex flex-wrap gap-2 sm:gap-3">
              <button
                type="button"
                onClick={onLeaveRoom}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-2.5 text-xs font-bold text-rose-300 transition hover:bg-rose-500/25 sm:rounded-2xl sm:px-4 sm:py-3 sm:text-sm"
                title="Leave to Main Menu"
              >
                <LogOut className="h-4 w-4" />
                <span>Leave</span>
              </button>
              {roomType !== 'random' && (
                <button
                  type="button"
                  onClick={onBackToLobby}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-xs font-bold text-zinc-200 transition hover:bg-zinc-800 sm:rounded-2xl sm:py-3 sm:text-sm"
                >
                  <Settings2 className="h-4 w-4" />
                  <span>Room Settings</span>
                </button>
              )}
              <button
                type="button"
                onClick={onPlayAgain}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 px-3 py-2.5 text-xs font-extrabold text-zinc-950 shadow-lg shadow-amber-500/20 transition hover:brightness-105 sm:rounded-2xl sm:py-3 sm:text-sm"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Play Again</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-semibold text-zinc-400">
                Waiting for host to deal next round…
              </p>
              <button
                type="button"
                onClick={onLeaveRoom}
                className="flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-2 text-xs font-bold text-rose-300 transition hover:bg-rose-500/25"
              >
                <LogOut className="h-4 w-4" />
                Leave
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
