import React, { useMemo, useState } from 'react';
import { Flame, Sparkles, X } from 'lucide-react';
import { CardSuitColor, CardValue, GameMode } from '../../shared/types';
import { getCardPreviewDataUrl } from '../three/cardTextures';

interface CardGuideItem {
  title: string;
  color: CardSuitColor;
  value: CardValue;
  summary: string;
  example: string;
}

const CLASSIC_CARDS: CardGuideItem[] = [
  {
    title: 'Number Cards (0–9)',
    color: 'blue',
    value: '5',
    summary: 'Match either the color or the number of the top discard card.',
    example: 'Example: On a Red 5, you can play Blue 5 or Red 9.',
  },
  {
    title: 'Skip',
    color: 'red',
    value: 'skip',
    summary: 'The next player in turn order loses their turn.',
    example: 'Example: In a 2-player game, Skip makes it your turn again immediately!',
  },
  {
    title: 'Reverse',
    color: 'green',
    value: 'reverse',
    summary: 'Flips turn direction (Clockwise ⇄ Counter-Clockwise).',
    example: '2-Player Rule: With 2 active players, Reverse acts like Skip so you play again.',
  },
  {
    title: 'Draw Two (+2)',
    color: 'yellow',
    value: 'draw2',
    summary: 'Next player draws 2 cards and loses their turn (non-stacking in Classic).',
    example: 'Example: Play Yellow +2 on Yellow 4 — next player takes 2 cards.',
  },
  {
    title: 'Wild',
    color: 'wild',
    value: 'wild',
    summary: 'Play on anything and choose the next active color.',
    example: 'Example: Out of Red? Drop Wild and switch the table to Green.',
  },
  {
    title: 'Wild Draw Four (+4)',
    color: 'wild',
    value: 'wild_draw4',
    summary: 'Choose the next color AND force the next player to draw 4 and skip.',
    example: 'Example: Play Wild +4, pick Blue — opponent draws 4 cards.',
  },
];

const NO_MERCY_CARDS: CardGuideItem[] = [
  {
    title: '7 — Swap Hands',
    color: 'red',
    value: '7',
    summary: 'Trade your entire hand with any active player at the table!',
    example: 'Example: You have 11 cards and Apex Bot has 2 — play 7 to steal their 2-card hand!',
  },
  {
    title: '0 — Pass All Hands',
    color: 'blue',
    value: '0',
    summary: 'Every active player passes their entire hand 1 seat in the direction of play.',
    example: 'Example: Clockwise play — your hand goes left, and you receive the hand from your right.',
  },
  {
    title: 'Skip Everyone',
    color: 'green',
    value: 'skip_everyone',
    summary: 'Skips ALL other players at the table so you immediately go again!',
    example: 'Example: Play Green Skip Everyone, then immediately drop another Green card.',
  },
  {
    title: 'Discard All',
    color: 'yellow',
    value: 'discard_all',
    summary: 'Discards this card PLUS every card of that same color in your hand at once!',
    example: 'Example: Holding 4 Yellow cards + Yellow Discard All = dump all 5 cards in 1 turn!',
  },
  {
    title: 'Draw +4 (Stackable)',
    color: 'red',
    value: 'draw4',
    summary: 'Adds +4 to the draw stack! Next player must stack +4/+6/+10 or draw the total.',
    example: 'Example: Stack +4 onto an incoming +2 so the next player faces +6!',
  },
  {
    title: 'Wild Reverse +4',
    color: 'wild',
    value: 'wild_reverse_draw4',
    summary: 'Flips direction, sets the color, and adds +4 to the stack.',
    example: '2-Player Rule: Reverses back onto YOU unless you can stack another +4/+6/+10!',
  },
  {
    title: 'Wild +6 & Wild +10',
    color: 'wild',
    value: 'wild_draw10',
    summary: 'Massive stackable penalties! Can only be stacked with equal or higher (+10 beats all).',
    example: 'Example: Stack +10 onto +6 -> next player faces +16 (and might hit 25-Card KO!).',
  },
  {
    title: 'Wild Color Roulette',
    color: 'wild',
    value: 'wild_color_roulette',
    summary: 'Next player picks a color, draws cards until they pull that color, and loses their turn.',
    example: 'Example: Opponent picks Blue and draws 4 non-Blue cards before hitting Blue = +5 cards!',
  },
];

interface Props {
  mode: GameMode;
  onClose: () => void;
}

export const RulesModal: React.FC<Props> = ({ mode, onClose }) => {
  const [viewMode, setViewMode] = useState<GameMode>(mode);

  const items = useMemo(() => {
    const list = viewMode === 'no_mercy' ? NO_MERCY_CARDS : CLASSIC_CARDS;
    return list.map((item) => ({
      ...item,
      img: getCardPreviewDataUrl(item.color, item.value),
    }));
  }, [viewMode]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="animate-[modalSpring_0.28s_ease-out_both] relative flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-[2rem] border border-zinc-700 bg-[#12141e]/98 text-slate-100 shadow-2xl">
        <div className="flex items-center justify-between border-b border-zinc-800 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400">
              {viewMode === 'no_mercy' ? (
                <Flame className="h-5 w-5" />
              ) : (
                <Sparkles className="h-5 w-5" />
              )}
            </div>
            <div>
              <h2 className="font-serif text-xl font-bold text-white sm:text-2xl">
                Card Visual Guide & Rules
              </h2>
              <p className="text-xs text-zinc-400">
                Currently viewing: <strong className="text-amber-300">{viewMode === 'no_mercy' ? 'UNO No Mercy' : 'Classic UNO'}</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden rounded-xl bg-zinc-950 p-1 text-xs font-bold sm:flex">
              <button
                type="button"
                onClick={() => setViewMode('classic')}
                className={`rounded-lg px-2.5 py-1 transition ${
                  viewMode === 'classic' ? 'bg-amber-500 text-zinc-950 shadow-sm' : 'text-zinc-400'
                }`}
              >
                Classic
              </button>
              <button
                type="button"
                onClick={() => setViewMode('no_mercy')}
                className={`rounded-lg px-2.5 py-1 transition ${
                  viewMode === 'no_mercy' ? 'bg-rose-500 text-white shadow-sm' : 'text-zinc-400'
                }`}
              >
                No Mercy
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-zinc-800 p-2 text-zinc-300 transition hover:bg-zinc-700"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="space-y-4 overflow-y-auto p-6">
          {viewMode === 'no_mercy' && (
            <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-xs text-rose-200">
              <strong className="text-sm text-rose-300">🔥 Mercy Rule (25-Card Elimination):</strong>{' '}
              If any player ever holds <strong>25 or more cards</strong> in their hand, they are immediately knocked out! Win by emptying your hand OR being the last player standing.
            </div>
          )}

          <div className="grid gap-3.5 sm:grid-cols-2">
            {items.map((item) => (
              <div
                key={item.title}
                className="flex gap-3.5 rounded-2xl border border-zinc-800 bg-zinc-900/90 p-3.5 shadow-sm"
              >
                <img
                  src={item.img}
                  alt={item.title}
                  className="h-24 w-16 shrink-0 rounded-lg border border-zinc-700 object-cover shadow-md"
                />
                <div className="min-w-0">
                  <div className="text-sm font-extrabold text-white">{item.title}</div>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-300">{item.summary}</p>
                  <p className="mt-1.5 rounded-lg bg-zinc-950 px-2 py-1 text-[11px] font-semibold text-amber-300">
                    {item.example}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-3.5 text-xs text-zinc-300">
            <strong className="text-amber-300">Calling UNO!:</strong> When you drop down to 1 card (or have 2 cards with a playable card on your turn), press <strong>SHOUT UNO!</strong> before an opponent taps <strong>Catch UNO (+2)</strong>!
          </div>
        </div>
      </div>
    </div>
  );
};
