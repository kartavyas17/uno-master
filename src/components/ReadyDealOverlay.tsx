import React, { useEffect, useRef, useState } from 'react';
import { Crown, Sparkles } from 'lucide-react';
import { sfx } from '../lib/sound';

interface Props {
  startingCards: number;
  playerCount: number;
  onDealStart: () => void;
  onComplete: () => void;
}

export const ReadyDealOverlay: React.FC<Props> = ({
  startingCards,
  playerCount,
  onDealStart,
  onComplete,
}) => {
  const [stage, setStage] = useState<'ready' | '3' | '2' | '1' | 'dealing'>('ready');
  const callbacksRef = useRef({ onDealStart, onComplete });
  callbacksRef.current = { onDealStart, onComplete };

  useEffect(() => {
    sfx.speak('Are you ready?', true);
    sfx.countdownBeep(false);

    const t1 = setTimeout(() => {
      setStage('3');
      sfx.countdownBeep(false);
    }, 450);
    const t2 = setTimeout(() => {
      setStage('2');
      sfx.countdownBeep(false);
    }, 800);
    const t3 = setTimeout(() => {
      setStage('1');
      sfx.countdownBeep(false);
    }, 1150);
    const t4 = setTimeout(() => {
      setStage('dealing');
      sfx.countdownBeep(true);
      callbacksRef.current.onDealStart();
    }, 1500);
    const t5 = setTimeout(() => {
      callbacksRef.current.onComplete();
    }, 2950);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
      clearTimeout(t5);
    };
  }, []);

  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-black/60">
      <div
        key={stage}
        className="animate-[popReady_0.35s_ease-out_both] flex flex-col items-center rounded-[2rem] border border-zinc-700 bg-[#12141e]/95 px-10 py-7 text-center shadow-2xl"
      >
        {stage === 'ready' && (
          <>
            <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-400/30 bg-amber-500/15 text-amber-400">
              <Crown className="h-6 w-6" />
            </div>
            <div className="font-serif text-3xl font-bold text-white sm:text-4xl">
              Are You Ready?
            </div>
            <div className="mt-1 text-xs font-semibold text-zinc-400">
              {playerCount} players • {startingCards} cards each
            </div>
          </>
        )}

        {(stage === '3' || stage === '2' || stage === '1') && (
          <div className="bg-gradient-to-br from-amber-300 to-amber-500 bg-clip-text font-serif text-7xl font-black text-transparent">
            {stage}
          </div>
        )}

        {stage === 'dealing' && (
          <>
            <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-400/30 bg-amber-500/15 text-amber-400">
              <Sparkles className="h-6 w-6" />
            </div>
            <div className="font-serif text-2xl font-bold text-white sm:text-3xl">
              Dealing Cards…
            </div>
            <div className="mt-1 text-xs font-semibold text-zinc-400">
              Shuffling & dealing {startingCards} cards to every seat
            </div>
          </>
        )}
      </div>
    </div>
  );
};
