import React, { useState } from 'react';
import { HelpCircle } from 'lucide-react';

interface Props {
  title: string;
  description: string;
}

export const RuleHelpTip: React.FC<Props> = ({ title, description }) => {
  const [open, setOpen] = useState(false);

  return (
    <span className="relative inline-flex items-center">
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        aria-label={`Explain ${title}`}
        className="ml-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-zinc-800 text-amber-400 transition hover:bg-zinc-700"
      >
        <HelpCircle className="h-3.5 w-3.5" />
      </button>

      {open && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute bottom-full left-1/2 z-50 mb-2 w-60 -translate-x-1/2 rounded-2xl border border-zinc-700 bg-zinc-900 p-3 text-left shadow-2xl"
        >
          <div className="text-xs font-extrabold text-amber-300">{title}</div>
          <div className="mt-1 text-[11px] leading-relaxed text-zinc-300">{description}</div>
        </div>
      )}
    </span>
  );
};
