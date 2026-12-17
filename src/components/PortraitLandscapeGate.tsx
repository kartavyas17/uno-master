import React, { useEffect, useState } from 'react';
import { Crown, Maximize2, RotateCw, Smartphone } from 'lucide-react';
import { forceLandscapeFullscreen } from '../lib/crazyGames';

function checkMustRotateToLandscape(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window.innerWidth;
  const h = window.innerHeight;
  const isPortrait = h > w;
  if (!isPortrait) return false;

  const isCoarsePointer = window.matchMedia?.('(pointer: coarse)')?.matches ?? false;
  const isSmallScreen = w < 768;
  return isCoarsePointer || isSmallScreen;
}

export const PortraitLandscapeGate: React.FC = () => {
  const [blocked, setBlocked] = useState<boolean>(() => checkMustRotateToLandscape());

  useEffect(() => {
    const update = () => setBlocked(checkMustRotateToLandscape());
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    forceLandscapeFullscreen();
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, []);

  if (!blocked) return null;

  return (
    <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-gradient-to-br from-[#07080d] via-[#11131e] to-[#0a0c12] p-6 text-center text-slate-100 select-none">
      <div className="relative z-10 flex max-w-sm flex-col items-center rounded-[2rem] border border-zinc-800 bg-zinc-900/95 p-7 shadow-2xl">
        <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1 text-[11px] font-extrabold text-amber-300">
          <Crown className="h-3 w-3 text-amber-400" />
          UNO Master 3D
        </div>

        <div className="relative my-3 flex h-20 w-20 items-center justify-center rounded-3xl border border-zinc-800 bg-zinc-950 text-amber-400 shadow-inner">
          <Smartphone className="h-10 w-10 animate-[spin_2.6s_ease-in-out_infinite]" />
          <RotateCw className="absolute -right-1 -top-1 h-6 w-6 rounded-full bg-amber-500 p-1 text-zinc-950 shadow" />
        </div>

        <h2 className="mt-2 font-serif text-2xl font-bold text-white">
          Rotate to Landscape
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-zinc-400">
          UNO Master 3D runs in <strong>Landscape Fullscreen</strong> so cards, players, and animations stay crystal clear. Tap below or turn your device sideways!
        </p>

        <button
          type="button"
          onClick={() => void forceLandscapeFullscreen()}
          className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-500 px-5 py-2.5 text-xs font-extrabold text-zinc-950 shadow-lg shadow-amber-500/20 transition active:scale-95"
        >
          <Maximize2 className="h-4 w-4" />
          Enter Landscape Fullscreen
        </button>
      </div>
    </div>
  );
};
