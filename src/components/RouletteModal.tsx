import React from 'react';
import { Sparkles } from 'lucide-react';
import { CardColor } from '../../shared/types';

interface Props {
  playedByName: string;
  onSelect: (color: CardColor) => void;
}

const COLORS: { id: CardColor; label: string; bg: string }[] = [
  { id: 'red', label: 'Red', bg: 'from-rose-500 to-red-600 text-white' },
  { id: 'yellow', label: 'Yellow', bg: 'from-yellow-300 to-amber-500 text-slate-950' },
  { id: 'green', label: 'Green', bg: 'from-emerald-400 to-green-600 text-white' },
  { id: 'blue', label: 'Blue', bg: 'from-sky-400 to-blue-600 text-white' },
];

export const RouletteModal: React.FC<Props> = ({ playedByName, onSelect }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="animate-[modalSpring_0.28s_ease-out_both] w-full max-w-md rounded-[2rem] border border-zinc-700 bg-[#12141e]/98 p-6 text-slate-100 shadow-2xl">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400">
          <Sparkles className="h-6 w-6" />
        </div>
        <h2 className="text-center font-serif text-2xl font-bold text-white">
          Wild Color Roulette!
        </h2>
        <p className="mt-2 text-center text-sm text-zinc-300">
          <span className="font-bold text-amber-400">{playedByName}</span> hit you with Color Roulette!
          Pick a color — you will draw cards until you pull that color, then lose your turn.
        </p>

        <div className="mt-5 grid grid-cols-2 gap-3">
          {COLORS.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => onSelect(c.id)}
              className={`flex h-20 items-center justify-center rounded-2xl bg-gradient-to-br ${c.bg} text-lg font-extrabold shadow-lg ring-2 ring-white/25 transition hover:scale-[1.03]`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
