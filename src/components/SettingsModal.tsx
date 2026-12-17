import React from 'react';
import { Camera, Cpu, Megaphone, Music, Sparkles, Volume2, X } from 'lucide-react';
import { UserPreferences } from '../lib/settings';
import { AVATAR_OPTIONS } from './LobbyScreen';
import { RuleHelpTip } from './RuleHelpTip';

interface Props {
  prefs: UserPreferences;
  onChange: (next: UserPreferences) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<Props> = ({ prefs, onChange, onClose }) => {
  const update = (patch: Partial<UserPreferences>) => {
    onChange({ ...prefs, ...patch });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="animate-[modalSpring_0.28s_ease-out_both] relative max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-[2rem] border border-zinc-700 bg-[#12141e]/98 p-6 text-slate-100 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-xl bg-zinc-800 p-2 text-zinc-300 transition hover:bg-zinc-700"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="text-xs font-extrabold uppercase tracking-[0.2em] text-amber-400">
          Arena Preferences
        </div>
        <h2 className="mt-1 font-serif text-2xl font-bold text-white">Settings & Audio</h2>
        <p className="mt-1 text-xs text-zinc-400">
          Customize voice announcements, background music, sound effects, performance mode, and your profile.
        </p>

        <div className="mt-5 space-y-3.5">
          {/* Nickname & Avatar */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/90 p-4">
            <label className="text-xs font-bold uppercase tracking-wider text-amber-300">
              Your Display Name
            </label>
            <input
              type="text"
              maxLength={18}
              value={prefs.nickname}
              onChange={(e) => update({ nickname: e.target.value })}
              placeholder="e.g. Alex"
              className="mt-1.5 w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2 text-sm font-medium text-white placeholder-zinc-500 outline-none focus:border-amber-400"
            />
            <div className="mt-3 flex flex-wrap gap-2">
              {AVATAR_OPTIONS.slice(0, 8).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => update({ avatar: opt.id })}
                  className={`flex h-9 w-9 items-center justify-center rounded-xl border text-lg transition ${
                    prefs.avatar === opt.id
                      ? 'scale-105 border-amber-400 bg-amber-500/20 shadow-sm'
                      : 'border-zinc-700 bg-zinc-950 hover:bg-zinc-800'
                  }`}
                >
                  {opt.emoji}
                </button>
              ))}
            </div>
          </div>

          {/* Voice Announcer */}
          <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-zinc-800 bg-zinc-900/90 px-4 py-3">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
                <Megaphone className="h-4 w-4" />
              </div>
              <div>
                <div className="flex items-center text-sm font-bold text-white">
                  Voice Announcer
                  <RuleHelpTip
                    title="Voice Announcer"
                    description="Speaks aloud card calls like 'Plus Four, selected color is Yellow!' and 'UNO!'."
                  />
                </div>
                <div className="text-[11px] text-zinc-400">Spoken +2/+4/+10, Wild colors & UNO calls</div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={prefs.voiceEnabled}
              onChange={(e) => update({ voiceEnabled: e.target.checked })}
              className="h-5 w-5 accent-amber-400"
            />
          </label>

          {/* Sound Effects */}
          <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-zinc-800 bg-zinc-900/90 px-4 py-3">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
                <Volume2 className="h-4 w-4" />
              </div>
              <div>
                <div className="flex items-center text-sm font-bold text-white">
                  Sound Effects (SFX)
                  <RuleHelpTip
                    title="Sound Effects"
                    description="Plays card flip ticks, UNO chimes, penalty alerts, and win fanfares."
                  />
                </div>
                <div className="text-[11px] text-zinc-400">Card flips, UNO chimes & knockouts</div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={prefs.sfxEnabled}
              onChange={(e) => update({ sfxEnabled: e.target.checked })}
              className="h-5 w-5 accent-amber-400"
            />
          </label>

          {/* Background Music */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/90 px-4 py-3">
            <label className="flex cursor-pointer items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/15 text-violet-400">
                  <Music className="h-4 w-4" />
                </div>
                <div>
                  <div className="flex items-center text-sm font-bold text-white">
                    Background Music
                    <RuleHelpTip
                      title="Lounge Music"
                      description="Plays an ambient melody in the background while you play."
                    />
                  </div>
                  <div className="text-[11px] text-zinc-400">Subtle lounge groove during matches</div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={prefs.musicEnabled}
                onChange={(e) => update({ musicEnabled: e.target.checked })}
                className="h-5 w-5 accent-amber-400"
              />
            </label>

            {prefs.musicEnabled && (
              <div className="mt-3 flex items-center gap-3 pl-12">
                <span className="text-[11px] font-bold text-zinc-300">Volume</span>
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={prefs.musicVolume}
                  onChange={(e) => update({ musicVolume: Number(e.target.value) })}
                  className="flex-1 accent-amber-400"
                />
                <span className="w-9 text-right text-xs font-bold text-amber-300">
                  {Math.round(prefs.musicVolume * 100)}%
                </span>
              </div>
            )}
          </div>

          {/* Highlight Playable Cards */}
          <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-zinc-800 bg-zinc-900/90 px-4 py-3">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <div className="flex items-center text-sm font-bold text-white">
                  Highlight Playable Cards
                  <RuleHelpTip
                    title="Playable Card Flash / Glow"
                    description="ON: Playable cards in your hand lift and glow on your turn. OFF: All cards look uniform so you spot matches yourself!"
                  />
                </div>
                <div className="text-[11px] text-zinc-400">Glow & lift legal moves on your turn</div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={prefs.highlightPlayable}
              onChange={(e) => update({ highlightPlayable: e.target.checked })}
              className="h-5 w-5 accent-amber-400"
            />
          </label>

          {/* Default Camera */}
          <div className="flex items-center justify-between rounded-2xl border border-zinc-800 bg-zinc-900/90 px-4 py-3">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-800 text-amber-400">
                <Camera className="h-4 w-4" />
              </div>
              <div>
                <div className="text-sm font-bold text-white">Default 3D Camera</div>
                <div className="text-[11px] text-zinc-400">Table perspective when game begins</div>
              </div>
            </div>
            <div className="flex rounded-xl bg-zinc-950 p-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => update({ defaultCamera: 'cozy' })}
                className={`rounded-lg px-2.5 py-1 transition ${
                  prefs.defaultCamera === 'cozy' ? 'bg-amber-500 text-zinc-950 shadow' : 'text-zinc-400'
                }`}
              >
                Arena 3D
              </button>
              <button
                type="button"
                onClick={() => update({ defaultCamera: 'top' })}
                className={`rounded-lg px-2.5 py-1 transition ${
                  prefs.defaultCamera === 'top' ? 'bg-amber-500 text-zinc-950 shadow' : 'text-zinc-400'
                }`}
              >
                Top View
              </button>
            </div>
          </div>

          {/* Graphics & Thermal Mode */}
          <div className="flex items-center justify-between rounded-2xl border border-zinc-800 bg-zinc-900/90 px-4 py-3">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-500/15 text-teal-400">
                <Cpu className="h-4 w-4" />
              </div>
              <div>
                <div className="flex items-center text-sm font-bold text-white">
                  Performance Mode
                  <RuleHelpTip
                    title="Thermal & Battery Optimization"
                    description="Cool Eco keeps 60fps card animations while turning off heavy real-time shadow passes so phones and laptops stay cool."
                  />
                </div>
                <div className="text-[11px] text-zinc-400">Prevents device heating during long rounds</div>
              </div>
            </div>
            <div className="flex rounded-xl bg-zinc-950 p-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => update({ graphicsQuality: 'eco' })}
                className={`rounded-lg px-2.5 py-1 transition ${
                  prefs.graphicsQuality === 'eco' ? 'bg-emerald-500 text-zinc-950 shadow' : 'text-zinc-400'
                }`}
              >
                Cool Eco
              </button>
              <button
                type="button"
                onClick={() => update({ graphicsQuality: 'high' })}
                className={`rounded-lg px-2.5 py-1 transition ${
                  prefs.graphicsQuality === 'high' ? 'bg-amber-500 text-zinc-950 shadow' : 'text-zinc-400'
                }`}
              >
                Ultra 3D
              </button>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full rounded-2xl bg-gradient-to-r from-amber-400 to-amber-500 py-3 text-sm font-extrabold text-zinc-950 shadow-lg shadow-amber-500/20 transition hover:brightness-105"
        >
          Save & Done
        </button>
      </div>
    </div>
  );
};
