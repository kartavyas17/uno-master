import React, { useEffect, useState } from 'react';
import { Crown, Sparkles } from 'lucide-react';

interface Props {
  onDone: () => void;
}

export const UnoMasterIntro: React.FC<Props> = ({ onDone }) => {
  const [phase, setPhase] = useState<'reveal' | 'crt_line' | 'crt_split'>('reveal');

  useEffect(() => {
    const t1 = setTimeout(() => setPhase('crt_line'), 1900);
    const t2 = setTimeout(() => setPhase('crt_split'), 2260);
    const t3 = setTimeout(() => onDone(), 2800);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [onDone]);

  return (
    <div
      onClick={onDone}
      className="fixed inset-0 z-50 cursor-pointer overflow-hidden select-none"
    >
      {/* Obsidian CRT split shutters */}
      <div
        className={`absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-[#06070b] to-[#11131d] transition-transform duration-500 ease-out ${
          phase === 'crt_split' ? '-translate-y-full' : 'translate-y-0'
        }`}
      />
      <div
        className={`absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#06070b] to-[#11131d] transition-transform duration-500 ease-out ${
          phase === 'crt_split' ? 'translate-y-full' : 'translate-y-0'
        }`}
      />

      {/* Glowing golden CRT center beam */}
      <div
        className={`pointer-events-none absolute left-0 right-0 top-1/2 z-20 -translate-y-1/2 bg-gradient-to-r from-amber-400 via-white to-amber-400 shadow-[0_0_32px_rgba(251,191,36,0.9)] transition-all duration-300 ${
          phase === 'crt_line'
            ? 'h-1.5 scale-x-100 opacity-100'
            : phase === 'crt_split'
              ? 'h-24 scale-x-105 opacity-0'
              : 'h-0 scale-x-0 opacity-0'
        }`}
      />

      <div
        className={`relative z-10 flex h-full w-full flex-col items-center justify-center px-6 text-center transition-all duration-300 ${
          phase === 'reveal' ? 'scale-y-100 opacity-100' : 'scale-y-0 opacity-0'
        }`}
      >
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl border border-amber-400/40 bg-zinc-900/90 shadow-xl shadow-amber-500/20">
          <Crown className="h-8 w-8 text-amber-400 animate-pulse" />
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-zinc-900/85 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.22em] text-amber-300 shadow-sm">
          <Sparkles className="h-3.5 w-3.5 text-amber-400" />
          3D Multiplayer Card Arena
        </div>

        <div className="relative mt-4 max-w-2xl">
          <h1 className="animate-[handwriteReveal_1.65s_cubic-bezier(0.22,1,0.36,1)_both] font-serif text-5xl font-black tracking-tight text-white drop-shadow-sm sm:text-7xl">
            <span className="bg-gradient-to-r from-amber-300 via-yellow-100 to-amber-400 bg-clip-text text-transparent">
              UNO MASTER
            </span>
          </h1>
          <div className="mx-auto mt-3 h-0.5 w-64 animate-[handwriteReveal_1.7s_ease-out_0.15s_both] rounded-full bg-gradient-to-r from-transparent via-amber-400 to-transparent" />
        </div>

        <span className="mt-7 text-[11px] font-semibold text-zinc-400">
          Tap anywhere to enter arena
        </span>
      </div>
    </div>
  );
};
