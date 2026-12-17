import React, { useEffect, useMemo, useState } from 'react';
import { CardColor, UnoCard } from '../../shared/types';
import { formatCardName } from '../../shared/unoEngine';
import { getCardPreviewDataUrl } from '../three/cardTextures';

interface Props {
  card: UnoCard;
  myHand: UnoCard[];
  activePlayerCount: number;
  onSelect: (color: CardColor) => void;
  onCancel: () => void;
}

const COLORS: { id: CardColor; label: string; bg: string; ring: string }[] = [
  { id: 'red', label: 'Red', bg: 'from-rose-500 to-red-600 text-white', ring: 'hover:ring-rose-300' },
  { id: 'yellow', label: 'Yellow', bg: 'from-yellow-300 to-amber-500 text-slate-950', ring: 'hover:ring-yellow-300' },
  { id: 'green', label: 'Green', bg: 'from-emerald-400 to-green-600 text-white', ring: 'hover:ring-emerald-300' },
  { id: 'blue', label: 'Blue', bg: 'from-sky-400 to-blue-600 text-white', ring: 'hover:ring-sky-300' },
];

export const ColorPickerModal: React.FC<Props> = ({
  card,
  myHand,
  activePlayerCount,
  onSelect,
  onCancel,
}) => {
  const [readyToPick, setReadyToPick] = useState(false);

  // Guard against touch-to-click bleed-through right as the modal mounts under the player's finger
  useEffect(() => {
    setReadyToPick(false);
    const t = setTimeout(() => setReadyToPick(true), 280);
    return () => clearTimeout(t);
  }, [card.id]);

  const isTwoPlayerReverse4 = card.value === 'wild_reverse_draw4' && activePlayerCount === 2;

  const remainingHand = useMemo(
    () =>
      myHand
        .filter((c) => c.id !== card.id)
        .map((c) => ({
          card: c,
          img: getCardPreviewDataUrl(c.color, c.value),
        })),
    [myHand, card.id],
  );

  const colorCounts = useMemo(() => {
    const counts: Record<CardColor, number> = { red: 0, yellow: 0, green: 0, blue: 0 };
    for (const item of remainingHand) {
      if (item.card.color !== 'wild') {
        counts[item.card.color] += 1;
      }
    }
    return counts;
  }, [remainingHand]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="animate-[modalSpring_0.28s_ease-out_both] flex max-h-[92vh] w-full max-w-lg flex-col overflow-y-auto rounded-[2rem] border border-zinc-700/80 bg-[#12141e]/98 p-4 text-slate-100 shadow-2xl sm:p-6">
        <div className="text-center text-[11px] font-extrabold uppercase tracking-[0.2em] text-amber-400">
          Playing {formatCardName(card)}
        </div>
        <h2 className="mt-0.5 text-center font-serif text-xl font-bold text-white sm:text-2xl">
          Choose Next Color
        </h2>

        {isTwoPlayerReverse4 && (
          <div className="mt-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-center text-[11px] font-semibold text-amber-200">
            2-Player No Mercy Rule: Reversing bounces the +4 stack back onto you unless you can stack it!
          </div>
        )}

        {/* Your Remaining Cards Strip */}
        <div className="mt-3 rounded-2xl border border-zinc-800 bg-zinc-900/90 p-2.5">
          <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold text-zinc-300">
            <span>Your Remaining Cards ({remainingHand.length})</span>
            <span className="text-amber-400">Pick a color you hold!</span>
          </div>
          {remainingHand.length === 0 ? (
            <div className="py-2 text-center text-xs font-bold text-emerald-400">
              Last card! Any color wins the round!
            </div>
          ) : (
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {remainingHand.map((item) => (
                <img
                  key={item.card.id}
                  src={item.img}
                  alt={formatCardName(item.card)}
                  title={formatCardName(item.card)}
                  className="h-16 w-11 shrink-0 rounded-lg border border-zinc-700 object-cover shadow-sm sm:h-20 sm:w-14"
                />
              ))}
            </div>
          )}
        </div>

        {/* 4 Color Buttons with Live Card Counts */}
        <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {COLORS.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (!readyToPick) return;
                onSelect(c.id);
              }}
              className={`flex h-16 flex-col items-center justify-center rounded-2xl bg-gradient-to-br ${c.bg} font-extrabold shadow-lg ring-2 ring-white/25 transition duration-200 hover:scale-[1.03] sm:h-20 ${c.ring} ${!readyToPick ? 'opacity-90' : ''}`}
            >
              <span className="text-base tracking-wide">{c.label}</span>
              <span className="mt-0.5 text-[11px] font-bold opacity-90">
                {colorCounts[c.id]} {colorCounts[c.id] === 1 ? 'card' : 'cards'}
              </span>
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onCancel}
          className="mt-3 w-full rounded-xl border border-zinc-700 bg-zinc-900 py-2 text-xs font-bold text-zinc-300 transition hover:bg-zinc-800 sm:text-sm"
        >
          Cancel
        </button>
      </div>
    </div>
  );
};
