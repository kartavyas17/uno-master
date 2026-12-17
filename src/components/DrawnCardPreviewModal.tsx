import React, { useMemo } from 'react';
import { Check, Layers, Sparkles } from 'lucide-react';
import { UnoCard } from '../../shared/types';
import { formatCardName } from '../../shared/unoEngine';
import { getCardPreviewDataUrl } from '../three/cardTextures';

interface Props {
  cards: UnoCard[];
  playableCardId: string | null;
  reasonLabel?: string;
  onPlayCard: (cardId: string) => void;
  onKeepOrDismiss: () => void;
}

export const DrawnCardPreviewModal: React.FC<Props> = ({
  cards,
  playableCardId,
  reasonLabel,
  onPlayCard,
  onKeepOrDismiss,
}) => {
  const previews = useMemo(
    () =>
      cards.map((c) => ({
        card: c,
        img: getCardPreviewDataUrl(c.color, c.value),
        isPlayable: c.id === playableCardId,
      })),
    [cards, playableCardId],
  );

  const playableItem = previews.find((p) => p.isPlayable) ?? null;

  return (
    <div
      onClick={onKeepOrDismiss}
      className="fixed inset-0 z-50 flex cursor-pointer items-center justify-center bg-rose-200/20 p-3 backdrop-blur-md transition-opacity duration-300"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-[fadeUp_0.28s_ease-out_both] flex max-h-[90vh] w-full max-w-md cursor-default flex-col items-center overflow-y-auto rounded-[2rem] border border-white/75 bg-gradient-to-b from-white/70 via-rose-50/55 to-pink-100/50 p-4 text-center text-rose-950 shadow-[0_18px_50px_rgba(244,63,94,0.22)] ring-1 ring-rose-200/50 backdrop-blur-2xl sm:p-6"
      >
        <div className="inline-flex items-center gap-1.5 rounded-full border border-white/70 bg-white/65 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-rose-600 shadow-sm backdrop-blur-md">
          {playableItem ? (
            <>
              <Sparkles className="h-3.5 w-3.5 text-amber-500" />
              Playable Card Drawn!
            </>
          ) : (
            <>
              <Layers className="h-3.5 w-3.5 text-rose-500" />
              {reasonLabel || (cards.length > 1 ? `Drew ${cards.length} Cards` : 'Card Drawn')}
            </>
          )}
        </div>

        <h2 className="mt-2 font-serif text-xl font-bold text-rose-950 drop-shadow-sm sm:text-2xl">
          {playableItem
            ? `You Drew ${formatCardName(playableItem.card)}`
            : cards.length === 1
              ? `You Drew ${formatCardName(cards[0])}`
              : `You Drew ${cards.length} Cards`}
        </h2>

        {playableItem ? (
          <p className="mt-1 rounded-xl border border-emerald-200/80 bg-emerald-50/75 px-3 py-1.5 text-xs font-bold text-emerald-800 backdrop-blur-sm">
            This card is currently playable! Do you want to play?
          </p>
        ) : (
          <p className="mt-1 text-xs font-medium text-rose-900/75">
            {cards.length === 1
              ? 'Not playable right now — tap the card or blurred area to add to your deck.'
              : 'Tap any card, button, or blurred area to put these cards into your deck.'}
          </p>
        )}

        {/* Drawn Card(s) Visual Preview */}
        <div className="mt-4 flex max-w-full items-center justify-center gap-2.5 overflow-x-auto px-2 py-2">
          {previews.map((item) => (
            <button
              key={item.card.id}
              type="button"
              onClick={() => {
                if (item.isPlayable) {
                  onPlayCard(item.card.id);
                } else if (!playableItem) {
                  onKeepOrDismiss();
                }
              }}
              className={`group relative shrink-0 transition duration-200 hover:-translate-y-1 active:scale-95 ${
                cards.length === 1 ? 'w-28 sm:w-36' : 'w-20 sm:w-24'
              }`}
            >
              <img
                src={item.img}
                alt={formatCardName(item.card)}
                className={`w-full rounded-xl border-2 object-cover shadow-xl ${
                  item.isPlayable
                    ? 'border-emerald-400 ring-4 ring-emerald-300/65'
                    : 'border-white/80'
                }`}
              />
              {item.isPlayable && (
                <span className="mt-1.5 inline-block rounded-full bg-emerald-500 px-2.5 py-0.5 text-[10px] font-extrabold text-white shadow">
                  TAP TO PLAY
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Action Buttons */}
        {playableItem ? (
          <div className="mt-4 grid w-full grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onKeepOrDismiss}
              className="rounded-2xl border border-white/80 bg-white/65 py-2.5 text-xs font-extrabold text-rose-900 shadow-sm backdrop-blur-md transition hover:bg-white/85 sm:text-sm"
            >
              Add to Deck
            </button>
            <button
              type="button"
              onClick={() => onPlayCard(playableItem.card.id)}
              className="flex items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-green-600 py-2.5 text-xs font-extrabold text-white shadow-lg shadow-emerald-400/40 transition hover:brightness-105 sm:text-sm"
            >
              <Check className="h-4 w-4" />
              Yes, Play!
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={onKeepOrDismiss}
            className="mt-4 w-full rounded-2xl bg-gradient-to-r from-rose-500/90 to-pink-500/90 py-2.5 text-xs font-extrabold text-white shadow-lg shadow-rose-300/50 backdrop-blur-md transition hover:brightness-105 sm:text-sm"
          >
            Tap to Add to My Deck
          </button>
        )}
      </div>
    </div>
  );
};
