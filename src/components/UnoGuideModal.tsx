import React, { useState } from 'react';
import { Bot, Send, X } from 'lucide-react';
import { CardSuitColor, CardValue, ClientGameView, GameMode } from '../../shared/types';
import { formatCardName } from '../../shared/unoEngine';
import { getCardPreviewDataUrl } from '../three/cardTextures';

interface GuideMessage {
  id: string;
  sender: 'bot' | 'user';
  text: string;
  cardImg?: string;
}

interface Props {
  mode: GameMode;
  view: ClientGameView | null;
  onClose: () => void;
}

function answerQuestion(
  qRaw: string,
  mode: GameMode,
  view: ClientGameView | null,
): { text: string; card?: { color: CardSuitColor; value: CardValue } } {
  const q = qRaw.toLowerCase();

  if (
    view &&
    view.phase === 'playing' &&
    (q.includes('why') ||
      q.includes('hua') ||
      q.includes('happen') ||
      q.includes('last move'))
  ) {
    const lastLog = view.logs[view.logs.length - 1]?.text;
    const stackInfo =
      view.pendingDraw > 0
        ? ` Active +${view.pendingDraw} draw stack — stack a +${view.pendingDrawMin}+ card or draw ${view.pendingDraw}!`
        : '';
    return {
      text: `${lastLog ? `Last move: ${lastLog}` : 'The match is underway!'} Active color is ${view.activeColor.toUpperCase()}.${stackInfo}`,
      card: view.topDiscard ? { color: view.topDiscard.color, value: view.topDiscard.value } : undefined,
    };
  }

  if (q.includes('25') || q.includes('eliminat') || q.includes('mercy') || q.includes('knock')) {
    return {
      text: `Mercy Rule (25-Card KO): In UNO No Mercy, holding 25+ cards eliminates that player immediately!`,
    };
  }

  if (q.includes('roulette') || q.includes('wheel')) {
    return {
      text: `Wild Color Roulette: The next player chooses a color, draws until they pull that color, and loses their turn.`,
      card: { color: 'wild', value: 'wild_color_roulette' },
    };
  }

  if (q.includes('stack') || q.includes('+10') || q.includes('+6') || q.includes('+4') || q.includes('+2')) {
    if (mode === 'classic') {
      return {
        text: `In Classic UNO, +2 and Wild +4 do not stack unless Draw Stacking is turned ON in settings.`,
        card: { color: 'wild', value: 'wild_draw4' },
      };
    }
    return {
      text: `Draw Stacking: Defend against +2, +4, +6, or +10 by stacking any equal or higher Draw card!`,
      card: { color: 'wild', value: 'wild_draw10' },
    };
  }

  if (q.includes('7') || q.includes('swap') || q.includes('0') || q.includes('pass')) {
    return {
      text: `7-0 Rule: Playing 7 swaps hands with a chosen player; playing 0 rotates every hand around the table.`,
      card: { color: 'red', value: '7' },
    };
  }

  if (q.includes('uno') || q.includes('catch')) {
    return {
      text: `UNO Call: Press SHOUT UNO! at 1 card (or pre-arm at 2 cards on your turn) before an opponent catches you for +2 cards.`,
    };
  }

  return {
    text: `Ask about 25-Card KO, +4/+10 stacking, 7-0 Swap, Color Roulette, UNO calls, or "Why did that happen?"`,
  };
}

const QUICK_CHIPS = [
  '25-Card KO rule?',
  'How does +4/+10 stacking work?',
  'Explain 7 & 0 cards',
  'Color Roulette?',
  'Why did that happen?',
];

export const UnoGuideModal: React.FC<Props> = ({ mode, view, onClose }) => {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<GuideMessage[]>([
    {
      id: 'welcome',
      sender: 'bot',
      text: `Welcome to UNO Master Assistant! Ask about any card, rule, or recent move.`,
    },
  ]);

  const ask = (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    const res = answerQuestion(trimmed, mode, view);
    const img = res.card ? getCardPreviewDataUrl(res.card.color, res.card.value) : undefined;
    setMessages((prev) => [
      ...prev.slice(-10),
      { id: `u_${Date.now()}`, sender: 'user', text: trimmed },
      { id: `b_${Date.now() + 1}`, sender: 'bot', text: res.text, cardImg: img },
    ]);
    setInput('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="animate-[modalSpring_0.28s_ease-out_both] flex max-h-[85vh] w-full max-w-md flex-col overflow-hidden rounded-[2rem] border border-zinc-700 bg-[#12141e] text-slate-100 shadow-2xl">
        <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900 px-4 py-3">
          <div className="flex items-center gap-2">
            <Bot className="h-5 w-5 text-amber-400" />
            <div>
              <div className="text-sm font-extrabold text-white">UNO Master Assistant</div>
              <div className="text-[10px] text-zinc-400">
                {mode === 'no_mercy' ? 'UNO No Mercy Guide' : 'Classic UNO Guide'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-zinc-800 p-1.5 text-zinc-300 hover:bg-zinc-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="min-h-[200px] flex-1 space-y-2.5 overflow-y-auto p-3.5 text-xs">
          {messages.map((m) => (
            <div key={m.id} className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[88%] rounded-2xl px-3 py-2 leading-relaxed ${
                  m.sender === 'user'
                    ? 'bg-amber-500 font-semibold text-zinc-950'
                    : 'border border-zinc-800 bg-zinc-900 text-slate-100'
                }`}
              >
                {m.cardImg && (
                  <img
                    src={m.cardImg}
                    alt="Card reference"
                    className="mb-1.5 h-14 w-10 rounded border border-zinc-700 object-cover shadow"
                  />
                )}
                <div>{m.text}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="flex gap-1.5 overflow-x-auto border-t border-zinc-800 px-3 py-2">
          {QUICK_CHIPS.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => ask(chip)}
              className="shrink-0 whitespace-nowrap rounded-full border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-[10px] font-bold text-amber-300 transition hover:bg-zinc-800"
            >
              {chip}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            ask(input);
          }}
          className="flex items-center gap-1.5 border-t border-zinc-800 bg-zinc-950 p-2.5"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              view?.topDiscard ? `Ask about ${formatCardName(view.topDiscard)} or any rule…` : 'Ask any UNO rule…'
            }
            className="flex-1 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-white placeholder-zinc-500 outline-none focus:border-amber-400"
          />
          <button
            type="submit"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-zinc-950 hover:bg-amber-400"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
};
