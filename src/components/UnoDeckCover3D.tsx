import React from 'react';
import { GameMode } from '../../shared/types';

interface Props {
  mode: GameMode;
}

export const UnoDeckCover3D: React.FC<Props> = ({ mode }) => {
  const isNoMercy = mode === 'no_mercy';

  return (
    <div className="relative flex h-36 w-full items-center justify-center [perspective:700px]">
      {/* Peeking cards behind the deck box */}
      <div
        className={`absolute h-24 w-16 -translate-x-5 -translate-y-2 -rotate-12 rounded-xl border-2 border-white shadow-md transition duration-300 group-hover:-translate-x-7 group-hover:-rotate-[16deg] ${
          isNoMercy
            ? 'bg-gradient-to-br from-amber-400 to-rose-600'
            : 'bg-gradient-to-br from-sky-400 to-blue-600'
        }`}
      />
      <div
        className={`absolute h-24 w-16 translate-x-5 -translate-y-2 rotate-12 rounded-xl border-2 border-white shadow-md transition duration-300 group-hover:translate-x-7 group-hover:rotate-[16deg] ${
          isNoMercy
            ? 'bg-gradient-to-br from-rose-500 to-purple-900'
            : 'bg-gradient-to-br from-emerald-400 to-green-600'
        }`}
      />

      {/* 3D Tilted Deck Box */}
      <div
        className="relative h-28 w-20 transition duration-300 [transform:rotateY(-16deg)_rotateX(8deg)] [transform-style:preserve-3d] group-hover:[transform:rotateY(-4deg)_rotateX(2deg)_scale(1.06)]"
      >
        {/* Box Spine (3D right side depth) */}
        <div
          className={`absolute inset-y-0.5 -right-2.5 w-3 origin-left rounded-r-md [transform:rotateY(72deg)] ${
            isNoMercy ? 'bg-rose-950 border-r border-amber-400/50' : 'bg-red-900 border-r border-amber-300/40'
          }`}
        />

        {/* Box Top Lid Depth */}
        <div
          className={`absolute inset-x-0.5 -top-2 h-2.5 origin-bottom rounded-t-md [transform:rotateX(72deg)] ${
            isNoMercy ? 'bg-zinc-800' : 'bg-red-400'
          }`}
        />

        {/* Front Cover Face */}
        <div
          className={`relative flex h-full w-full flex-col items-center justify-between overflow-hidden rounded-xl border-2 p-1.5 shadow-2xl ${
            isNoMercy
              ? 'border-amber-400/80 bg-gradient-to-br from-zinc-900 via-rose-950 to-black text-white shadow-rose-500/30'
              : 'border-white/90 bg-gradient-to-br from-red-500 via-red-600 to-rose-800 text-white shadow-red-400/35'
          }`}
        >
          {/* Glossy diagonal sheen */}
          <div className="pointer-events-none absolute -left-8 -top-8 h-24 w-24 rotate-45 bg-white/15 blur-sm" />

          <div className="w-full text-center text-[7px] font-black uppercase tracking-widest text-amber-200/90">
            {isNoMercy ? "SHOW 'EM" : 'CLASSIC'}
          </div>

          {/* Signature Tilted Oval */}
          <div
            className={`flex h-12 w-16 -rotate-12 items-center justify-center rounded-[50%] border-2 shadow-inner ${
              isNoMercy
                ? 'border-amber-300 bg-gradient-to-br from-rose-600 to-red-900'
                : 'border-white bg-gradient-to-br from-amber-300 to-yellow-500'
            }`}
          >
            <span
              className={`font-sans text-lg font-black italic tracking-tighter drop-shadow ${
                isNoMercy ? 'text-amber-200' : 'text-red-700'
              }`}
            >
              UNO
            </span>
          </div>

          {isNoMercy ? (
            <div className="flex flex-col items-center leading-none">
              <span className="rounded bg-rose-600 px-1.5 py-0.5 text-[7px] font-black tracking-wider text-amber-200">
                NO MERCY
              </span>
              <span className="mt-0.5 text-[6px] font-bold text-white/75">+10 • +6 • 25 KO</span>
            </div>
          ) : (
            <div className="flex flex-col items-center leading-none">
              <span className="rounded bg-white/20 px-1.5 py-0.5 text-[7px] font-black tracking-wider text-amber-100">
                108 CARDS
              </span>
              <span className="mt-0.5 text-[6px] font-bold text-white/80">ORIGINAL DECK</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
