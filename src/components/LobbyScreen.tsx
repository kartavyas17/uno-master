import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Bot,
  Check,
  Copy,
  Crown,
  Flame,
  Globe,
  Link2,
  LogOut,
  Play,
  Plus,
  Settings,
  Sparkles,
  Trash2,
  User,
  Users,
  Zap,
} from 'lucide-react';
import {
  BotDifficulty,
  ChatMessage,
  ClientGameView,
  GameMode,
  RoomSettings,
} from '../../shared/types';
import { defaultSettingsForMode } from '../../shared/unoEngine';
import { UserPreferences } from '../lib/settings';
import { OnlineChatPanel } from './OnlineChatPanel';
import { RuleHelpTip } from './RuleHelpTip';
import { UnoDeckCover3D } from './UnoDeckCover3D';

export const AVATAR_OPTIONS = [
  { id: 'crown', emoji: '👑', label: 'Crown' },
  { id: 'flame', emoji: '🔥', label: 'Flame' },
  { id: 'bolt', emoji: '⚡', label: 'Bolt' },
  { id: 'moon', emoji: '🌙', label: 'Moon' },
  { id: 'star', emoji: '⭐', label: 'Star' },
  { id: 'gem', emoji: '💎', label: 'Gem' },
  { id: 'sparkle', emoji: '✨', label: 'Sparkle' },
  { id: 'shield', emoji: '🛡️', label: 'Shield' },
  { id: 'target', emoji: '🎯', label: 'Target' },
];

export function avatarEmoji(id: string): string {
  return AVATAR_OPTIONS.find((a) => a.id === id)?.emoji ?? '👑';
}

type HomeStep = 'menu' | 'single_tiles' | 'single_setup' | 'online';

interface Props {
  view: ClientGameView | null;
  chatMessages: ChatMessage[];
  prefs: UserPreferences;
  initialJoinCode: string;
  connected: boolean;
  pingMs: number | null;
  errorMsg: string | null;
  onCreateSinglePlayer: (
    name: string,
    avatar: string,
    botCount: number,
    settings: RoomSettings,
  ) => void;
  onFindRandomMatch: (name: string, avatar: string, mode: GameMode) => void;
  onStartRandomNow: () => void;
  onCreateRoom: (name: string, avatar: string, mode: GameMode) => void;
  onJoinRoom: (code: string, name: string, avatar: string) => void;
  onUpdateSettings: (patch: Partial<RoomSettings>) => void;
  onAddBot: () => void;
  onRemovePlayer: (id: string) => void;
  onStartMatch: () => void;
  onLeaveRoom: () => void;
  onSendChat: (text: string) => void;
  onOpenSettings: () => void;
  onOpenRules: (mode: GameMode) => void;
  onOpenAssistant: () => void;
}

export const LobbyScreen: React.FC<Props> = ({
  view,
  chatMessages,
  prefs,
  initialJoinCode,
  connected,
  pingMs,
  errorMsg,
  onCreateSinglePlayer,
  onFindRandomMatch,
  onStartRandomNow,
  onCreateRoom,
  onJoinRoom,
  onUpdateSettings,
  onAddBot,
  onRemovePlayer,
  onStartMatch,
  onLeaveRoom,
  onSendChat,
  onOpenSettings,
  onOpenRules,
  onOpenAssistant,
}) => {
  const [step, setStep] = useState<HomeStep>(initialJoinCode ? 'online' : 'menu');
  const [onlineTab, setOnlineTab] = useState<'random' | 'host' | 'join'>(
    initialJoinCode ? 'join' : 'random',
  );
  const [joinCode, setJoinCode] = useState(initialJoinCode);
  const [copiedType, setCopiedType] = useState<'code' | 'link' | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(12);

  // Single player setup state
  const [spBots, setSpBots] = useState(3);
  const [spSettings, setSpSettings] = useState<RoomSettings>(() => defaultSettingsForMode('classic'));

  useEffect(() => {
    if (!view || view.roomType !== 'random' || !view.matchmakingEndsAt) return;
    const tick = () => {
      const rem = Math.max(0, Math.ceil((view.matchmakingEndsAt! - Date.now()) / 1000));
      setSecondsLeft(rem);
    };
    tick();
    const timer = setInterval(tick, 350);
    return () => clearInterval(timer);
  }, [view?.matchmakingEndsAt, view?.roomType]);

  const playerName = prefs.nickname.trim() || 'Player 1';
  const playerAvatar = prefs.avatar || 'crown';

  const copyText = (text: string, type: 'code' | 'link') => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedType(type);
    setTimeout(() => setCopiedType(null), 1800);
  };

  // ==================== NOT IN A ROOM ====================
  if (!view) {
    return (
      <div className="relative flex min-h-screen w-full items-center justify-center overflow-y-auto bg-gradient-to-br from-[#07080d] via-[#0f121b] to-[#08090f] px-3 py-4 text-slate-100 sm:px-4 sm:py-8">
        <div className="relative z-10 my-auto w-full max-w-xl rounded-[2rem] border border-zinc-800 bg-[#12141e]/95 p-4 shadow-2xl sm:rounded-[2.2rem] sm:p-8">
          {/* Top Bar */}
          <div className="flex items-center justify-between">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1 text-xs font-extrabold text-amber-300">
              <Crown className="h-3.5 w-3.5 text-amber-400" />
              UNO Master 3D
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenAssistant}
                className="inline-flex items-center gap-1 rounded-full border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-[11px] font-bold text-zinc-300 hover:bg-zinc-800"
              >
                <Bot className="h-3 w-3 text-amber-400" />
                Guide
              </button>
              <div className="flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-xs font-semibold text-zinc-300">
                <span
                  className={`h-2 w-2 rounded-full ${
                    !connected
                      ? 'animate-pulse bg-amber-400'
                      : pingMs !== null && pingMs > 180
                        ? 'bg-rose-500'
                        : pingMs !== null && pingMs > 80
                          ? 'bg-amber-400'
                          : 'bg-emerald-400'
                  }`}
                />
                {connected ? (pingMs !== null ? `${pingMs} ms` : 'Online') : 'Connecting…'}
              </div>
            </div>
          </div>

          {/* STEP 1: CLEAN 3-OPTION HOME MENU */}
          {step === 'menu' && (
            <div className="mt-6">
              <h1 className="font-serif text-3xl font-bold tracking-tight text-white sm:text-4xl">
                UNO{' '}
                <span className="bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-500 bg-clip-text text-transparent">
                  Master Arena
                </span>
              </h1>
              <p className="mt-1.5 text-sm text-zinc-400">
                Playing as{' '}
                <span className="font-bold text-amber-300">
                  {avatarEmoji(playerAvatar)} {playerName}
                </span>
                . Choose your mode:
              </p>

              <div className="mt-6 space-y-3">
                <button
                  type="button"
                  onClick={() => setStep('single_tiles')}
                  className="group flex w-full items-center justify-between rounded-3xl border border-zinc-800 bg-zinc-900/90 p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-amber-400/50 hover:bg-zinc-900"
                >
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 text-zinc-950 shadow-md">
                      <User className="h-6 w-6" />
                    </div>
                    <div>
                      <div className="text-lg font-extrabold text-white">Single Player</div>
                      <div className="text-xs text-zinc-400">
                        Play Classic UNO or No Mercy vs Easy / Medium / Hard AI bots
                      </div>
                    </div>
                  </div>
                  <span className="text-sm font-bold text-amber-400 transition group-hover:translate-x-1">→</span>
                </button>

                <button
                  type="button"
                  onClick={() => setStep('online')}
                  className="group flex w-full items-center justify-between rounded-3xl border border-zinc-800 bg-zinc-900/90 p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-amber-400/50 hover:bg-zinc-900"
                >
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 text-zinc-950 shadow-md">
                      <Globe className="h-6 w-6" />
                    </div>
                    <div>
                      <div className="text-lg font-extrabold text-white">Play Online</div>
                      <div className="text-xs text-zinc-400">
                        Quick Match (4P Random Queue) or Private Room Code + Live Chat
                      </div>
                    </div>
                  </div>
                  <span className="text-sm font-bold text-emerald-400 transition group-hover:translate-x-1">→</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="group flex w-full items-center justify-between rounded-3xl border border-zinc-800/90 bg-zinc-950/80 p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-zinc-700 hover:bg-zinc-900"
                >
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-800 text-amber-400">
                      <Settings className="h-6 w-6" />
                    </div>
                    <div>
                      <div className="text-lg font-extrabold text-white">Settings & Profile</div>
                      <div className="text-xs text-zinc-400">
                        Voice announcer, SFX, music, performance mode & player name
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-zinc-400">Configure</span>
                </button>
              </div>
            </div>
          )}

          {/* STEP 2A: SINGLE PLAYER — 2 BIG TILES */}
          {step === 'single_tiles' && (
            <div className="mt-5">
              <button
                type="button"
                onClick={() => setStep('menu')}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-400 hover:text-amber-300"
              >
                <ArrowLeft className="h-4 w-4" /> Back
              </button>

              <h2 className="mt-3 font-serif text-3xl font-bold text-white">
                Choose Game Mode
              </h2>
              <p className="mt-1 text-xs text-zinc-400">
                Select a deck to customize bots, difficulty, starting cards, and rules.
              </p>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => {
                    setSpSettings(defaultSettingsForMode('classic'));
                    setStep('single_setup');
                  }}
                  className="group flex flex-col items-center rounded-3xl border-2 border-sky-500/30 bg-zinc-900/90 p-5 text-center shadow-md transition hover:-translate-y-1 hover:border-sky-400"
                >
                  <UnoDeckCover3D mode="classic" />
                  <div className="mt-3 font-serif text-2xl font-bold text-white">Classic UNO</div>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                    Original 108-card rules. Match color or number, Reverse, Skip, +2 & Wild +4.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSpSettings(defaultSettingsForMode('no_mercy'));
                    setStep('single_setup');
                  }}
                  className="group flex flex-col items-center rounded-3xl border-2 border-rose-500/35 bg-zinc-900/90 p-5 text-center shadow-md transition hover:-translate-y-1 hover:border-rose-400"
                >
                  <UnoDeckCover3D mode="no_mercy" />
                  <div className="mt-3 font-serif text-2xl font-bold text-white">UNO No Mercy</div>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                    Stack +4/+6/+10, 7-0 Swap & Pass, Color Roulette & 25-Card Knockout!
                  </p>
                </button>
              </div>
            </div>
          )}

          {/* STEP 2B: SINGLE PLAYER SETUP */}
          {step === 'single_setup' && (
            <div className="mt-5 space-y-4">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setStep('single_tiles')}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-400 hover:text-amber-300"
                >
                  <ArrowLeft className="h-4 w-4" /> Change Game
                </button>
                <span className="rounded-full border border-zinc-700 bg-zinc-900 px-3 py-1 text-xs font-extrabold text-amber-300">
                  {spSettings.mode === 'no_mercy' ? '🔥 UNO No Mercy' : '✨ Classic UNO'}
                </span>
              </div>

              <h2 className="font-serif text-2xl font-bold text-white">Single Player Setup</h2>

              <div className="rounded-2xl border border-zinc-800 bg-zinc-900/90 p-4">
                <div className="flex items-center justify-between">
                  <span className="flex items-center text-xs font-extrabold uppercase tracking-wider text-zinc-300">
                    AI Bots
                    <RuleHelpTip
                      title="AI Bots"
                      description="Choose 1 to 9 AI opponents (up to 10 total players at the 3D table)."
                    />
                  </span>
                  <span className="rounded-lg bg-amber-500/15 px-2.5 py-0.5 text-xs font-extrabold text-amber-300">
                    {spBots} {spBots === 1 ? 'Bot' : 'Bots'} ({spBots + 1} Players)
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={9}
                  value={spBots}
                  onChange={(e) => setSpBots(Number(e.target.value))}
                  className="mt-2.5 w-full accent-amber-400"
                />
                <div className="mt-2 flex gap-1.5">
                  {[1, 2, 3, 5, 9].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setSpBots(n)}
                      className={`flex-1 rounded-lg py-1 text-xs font-bold transition ${
                        spBots === n
                          ? 'bg-amber-500 text-zinc-950'
                          : 'bg-zinc-950 text-zinc-300 hover:bg-zinc-800'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-zinc-800 bg-zinc-900/90 p-4">
                <div className="flex items-center justify-between">
                  <span className="flex items-center text-xs font-extrabold uppercase tracking-wider text-zinc-300">
                    Bot Difficulty
                    <RuleHelpTip
                      title="AI Bot Difficulty"
                      description="Easy: relaxed plays. Medium: balanced strategy. Hard: ruthless stacking & UNO catching."
                    />
                  </span>
                  <span className="rounded-lg bg-violet-500/20 px-2.5 py-0.5 text-xs font-extrabold capitalize text-violet-300">
                    {spSettings.botDifficulty}
                  </span>
                </div>
                <div className="mt-2.5 grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'easy', label: 'Easy', sub: 'Casual' },
                      { id: 'medium', label: 'Medium', sub: 'Balanced' },
                      { id: 'hard', label: 'Hard', sub: 'Master' },
                    ] as { id: BotDifficulty; label: string; sub: string }[]
                  ).map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setSpSettings((s) => ({ ...s, botDifficulty: d.id }))}
                      className={`rounded-xl border px-2 py-2 text-center transition ${
                        spSettings.botDifficulty === d.id
                          ? 'border-amber-400 bg-amber-500 text-zinc-950 shadow-md'
                          : 'border-zinc-800 bg-zinc-950 text-zinc-300 hover:bg-zinc-800'
                      }`}
                    >
                      <div className="text-xs font-extrabold">{d.label}</div>
                      <div
                        className={`text-[10px] ${
                          spSettings.botDifficulty === d.id ? 'text-zinc-900' : 'text-zinc-500'
                        }`}
                      >
                        {d.sub}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-zinc-800 bg-zinc-900/90 p-4">
                <div className="flex items-center justify-between">
                  <span className="flex items-center text-xs font-extrabold uppercase tracking-wider text-zinc-300">
                    Starting Cards
                    <RuleHelpTip
                      title="Starting Cards"
                      description="Cards dealt to each player at the start of the round (3 to 15)."
                    />
                  </span>
                  <span className="rounded-lg bg-zinc-950 px-2.5 py-0.5 text-xs font-extrabold text-amber-300">
                    {spSettings.startingCards} cards
                  </span>
                </div>
                <input
                  type="range"
                  min={3}
                  max={15}
                  value={spSettings.startingCards}
                  onChange={(e) =>
                    setSpSettings((s) => ({ ...s, startingCards: Number(e.target.value) }))
                  }
                  className="mt-2.5 w-full accent-amber-400"
                />
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-zinc-800 bg-zinc-900/90 px-3.5 py-2.5 text-xs font-bold text-zinc-200">
                  <span className="flex items-center">
                    Stack Draw Cards
                    <RuleHelpTip
                      title="Stack Draw Cards"
                      description="Defend against +2/+4/+6/+10 with an equal or higher Draw card."
                    />
                  </span>
                  <input
                    type="checkbox"
                    checked={spSettings.stackingEnabled}
                    onChange={(e) =>
                      setSpSettings((s) => ({ ...s, stackingEnabled: e.target.checked }))
                    }
                    className="h-4 w-4 accent-amber-400"
                  />
                </label>

                <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-zinc-800 bg-zinc-900/90 px-3.5 py-2.5 text-xs font-bold text-zinc-200">
                  <span className="flex items-center">
                    7-0 Swap & Pass
                    <RuleHelpTip
                      title="7-0 Swap & Pass"
                      description="7 swaps hands with any player; 0 passes every hand around the table."
                    />
                  </span>
                  <input
                    type="checkbox"
                    checked={spSettings.sevenZeroRule}
                    onChange={(e) =>
                      setSpSettings((s) => ({ ...s, sevenZeroRule: e.target.checked }))
                    }
                    className="h-4 w-4 accent-amber-400"
                  />
                </label>

                <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-zinc-800 bg-zinc-900/90 px-3.5 py-2.5 text-xs font-bold text-zinc-200">
                  <span className="flex items-center">
                    Draw Until Playable
                    <RuleHelpTip
                      title="Draw Until Playable"
                      description="ON: Draw until you pull a playable card. OFF: Draw 1 card."
                    />
                  </span>
                  <input
                    type="checkbox"
                    checked={spSettings.drawUntilPlayable}
                    onChange={(e) =>
                      setSpSettings((s) => ({ ...s, drawUntilPlayable: e.target.checked }))
                    }
                    className="h-4 w-4 accent-amber-400"
                  />
                </label>

                <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-zinc-800 bg-zinc-900/90 px-3.5 py-2.5 text-xs font-bold text-zinc-200">
                  <span className="flex items-center">
                    25-Card Knockout
                    <RuleHelpTip
                      title="Mercy Rule (25 Cards)"
                      description="Holding 25 or more cards eliminates that player immediately!"
                    />
                  </span>
                  <input
                    type="checkbox"
                    checked={spSettings.mercyLimit > 0}
                    onChange={(e) =>
                      setSpSettings((s) => ({ ...s, mercyLimit: e.target.checked ? 25 : 0 }))
                    }
                    className="h-4 w-4 accent-amber-400"
                  />
                </label>
              </div>

              {errorMsg && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2 text-xs font-semibold text-rose-300">
                  {errorMsg}
                </div>
              )}

              <button
                type="button"
                disabled={!connected}
                onClick={() => onCreateSinglePlayer(playerName, playerAvatar, spBots, spSettings)}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-500 py-3.5 text-base font-extrabold text-zinc-950 shadow-xl transition hover:brightness-105 disabled:opacity-50"
              >
                <Play className="h-5 w-5 fill-zinc-950" />
                Deal Cards & Play!
              </button>
            </div>
          )}

          {/* STEP 2C: PLAY ONLINE (QUICK MATCH RANDOM 4P / PRIVATE HOST / JOIN CODE) */}
          {step === 'online' && (
            <div className="mt-5">
              <button
                type="button"
                onClick={() => setStep('menu')}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-400 hover:text-amber-300"
              >
                <ArrowLeft className="h-4 w-4" /> Back
              </button>

              <h2 className="mt-3 font-serif text-3xl font-bold text-white">Online Arena</h2>
              <p className="mt-1 text-xs text-zinc-400">
                Join the 4-player global queue or host/join a private code room with live chat.
              </p>

              <div className="mt-4 grid grid-cols-3 gap-1.5 rounded-2xl border border-zinc-800 bg-zinc-950 p-1.5">
                <button
                  type="button"
                  onClick={() => setOnlineTab('random')}
                  className={`rounded-xl py-2 text-xs font-extrabold transition sm:text-sm ${
                    onlineTab === 'random'
                      ? 'bg-amber-500 text-zinc-950 shadow'
                      : 'text-zinc-400 hover:bg-zinc-900'
                  }`}
                >
                  Quick Match
                </button>
                <button
                  type="button"
                  onClick={() => setOnlineTab('host')}
                  className={`rounded-xl py-2 text-xs font-extrabold transition sm:text-sm ${
                    onlineTab === 'host'
                      ? 'bg-amber-500 text-zinc-950 shadow'
                      : 'text-zinc-400 hover:bg-zinc-900'
                  }`}
                >
                  Host Code
                </button>
                <button
                  type="button"
                  onClick={() => setOnlineTab('join')}
                  className={`rounded-xl py-2 text-xs font-extrabold transition sm:text-sm ${
                    onlineTab === 'join'
                      ? 'bg-amber-500 text-zinc-950 shadow'
                      : 'text-zinc-400 hover:bg-zinc-900'
                  }`}
                >
                  Join Code
                </button>
              </div>

              {errorMsg && (
                <div className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2 text-xs font-semibold text-rose-300">
                  {errorMsg}
                </div>
              )}

              {onlineTab === 'random' && (
                <div className="mt-5">
                  <div className="mb-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-200">
                    <strong>Global 4-Player Matchmaking:</strong> Finds live players queued in the same mode. If fewer than 4 players join within 12s, AI bots automatically fill the remaining seats!
                  </div>
                  <div className="grid gap-3.5 sm:grid-cols-2">
                    <button
                      type="button"
                      disabled={!connected}
                      onClick={() => onFindRandomMatch(playerName, playerAvatar, 'classic')}
                      className="group flex flex-col items-center rounded-3xl border-2 border-sky-500/35 bg-zinc-900/90 p-4 text-center shadow-md transition hover:-translate-y-1 hover:border-sky-400 disabled:opacity-50"
                    >
                      <UnoDeckCover3D mode="classic" />
                      <div className="mt-2 font-serif text-xl font-bold text-white">
                        Classic UNO (4P)
                      </div>
                      <p className="mt-1 text-xs text-zinc-400">
                        Find 4 online players or start with 3 AI bots
                      </p>
                    </button>

                    <button
                      type="button"
                      disabled={!connected}
                      onClick={() => onFindRandomMatch(playerName, playerAvatar, 'no_mercy')}
                      className="group flex flex-col items-center rounded-3xl border-2 border-rose-500/40 bg-zinc-900/90 p-4 text-center shadow-md transition hover:-translate-y-1 hover:border-rose-400 disabled:opacity-50"
                    >
                      <UnoDeckCover3D mode="no_mercy" />
                      <div className="mt-2 font-serif text-xl font-bold text-white">
                        UNO No Mercy (4P)
                      </div>
                      <p className="mt-1 text-xs text-zinc-400">
                        Find 4 online players (+10, 7-0, 25 KO) or AI bots
                      </p>
                    </button>
                  </div>
                </div>
              )}

              {onlineTab === 'host' && (
                <div className="mt-5">
                  <div className="mb-2 text-xs font-bold uppercase tracking-wider text-zinc-400">
                    Pick a Game Tile to Host a Private Room
                  </div>
                  <div className="grid gap-3.5 sm:grid-cols-2">
                    <button
                      type="button"
                      disabled={!connected}
                      onClick={() => onCreateRoom(playerName, playerAvatar, 'classic')}
                      className="group flex flex-col items-center rounded-3xl border-2 border-sky-500/35 bg-zinc-900/90 p-4 text-center shadow-md transition hover:-translate-y-1 hover:border-sky-400 disabled:opacity-50"
                    >
                      <UnoDeckCover3D mode="classic" />
                      <div className="mt-2 font-serif text-xl font-bold text-white">
                        Classic UNO
                      </div>
                      <p className="mt-1 text-xs text-zinc-400">
                        Host private 108-card Classic UNO & get Room Code
                      </p>
                    </button>

                    <button
                      type="button"
                      disabled={!connected}
                      onClick={() => onCreateRoom(playerName, playerAvatar, 'no_mercy')}
                      className="group flex flex-col items-center rounded-3xl border-2 border-rose-500/40 bg-zinc-900/90 p-4 text-center shadow-md transition hover:-translate-y-1 hover:border-rose-400 disabled:opacity-50"
                    >
                      <UnoDeckCover3D mode="no_mercy" />
                      <div className="mt-2 font-serif text-xl font-bold text-white">
                        UNO No Mercy
                      </div>
                      <p className="mt-1 text-xs text-zinc-400">
                        Host private No Mercy (+10, 7-0, 25 KO) & get Room Code
                      </p>
                    </button>
                  </div>
                </div>
              )}

              {onlineTab === 'join' && (
                <div className="mt-5 space-y-4">
                  <div>
                    <label className="text-xs font-extrabold uppercase tracking-wider text-zinc-300">
                      Room Code
                    </label>
                    <input
                      type="text"
                      maxLength={8}
                      value={joinCode}
                      onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                      placeholder="Enter 6-letter code"
                      className="mt-1.5 w-full rounded-2xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-center font-mono text-xl font-black tracking-[0.25em] text-amber-300 placeholder:font-sans placeholder:text-sm placeholder:tracking-normal placeholder:text-zinc-500 outline-none focus:border-amber-400"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={!connected || joinCode.trim().length < 4}
                    onClick={() => onJoinRoom(joinCode, playerName, playerAvatar)}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-500 py-3.5 text-base font-extrabold text-zinc-950 shadow-lg transition hover:brightness-105 disabled:opacity-50"
                  >
                    <Users className="h-5 w-5" />
                    Enter Room
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ==================== INSIDE RANDOM MATCHMAKING LOBBY ====================
  if (view.roomType === 'random') {
    const slots = [0, 1, 2, 3];
    return (
      <div className="relative flex min-h-screen w-full items-center justify-center overflow-y-auto bg-gradient-to-br from-[#07080d] via-[#0f121b] to-[#08090f] px-3 py-4 text-slate-100 sm:px-4 sm:py-8">
        <div className="relative z-10 my-auto w-full max-w-3xl rounded-[2rem] border border-zinc-800 bg-[#12141e]/95 p-5 shadow-2xl sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.2em] text-emerald-400">
                <Globe className="h-3.5 w-3.5 animate-pulse" />
                Live Global Matchmaking
              </div>
              <h1 className="mt-1 font-serif text-2xl font-bold text-white sm:text-3xl">
                {view.settings.mode === 'no_mercy' ? 'UNO No Mercy' : 'Classic UNO'} • Searching ({view.players.length}/4)
              </h1>
            </div>
            <button
              type="button"
              onClick={onLeaveRoom}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-bold text-zinc-300 hover:bg-zinc-800"
            >
              <LogOut className="h-4 w-4 text-rose-400" />
              Cancel
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/25 bg-amber-500/10 px-4 py-3 text-xs">
            <span className="font-semibold text-amber-200">
              Looking for online players… Filling empty seats with AI bots in{' '}
              <strong className="text-base text-amber-300">{secondsLeft}s</strong>
            </span>
            <button
              type="button"
              onClick={onStartRandomNow}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-extrabold text-zinc-950 shadow transition hover:bg-amber-400"
            >
              <Zap className="h-3.5 w-3.5 fill-zinc-950" />
              Start Now with Bots
            </button>
          </div>

          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            <div className="space-y-2.5">
              {slots.map((slotIdx) => {
                const p = view.players[slotIdx];
                return (
                  <div
                    key={slotIdx}
                    className={`flex items-center justify-between rounded-2xl border px-4 py-3 ${
                      p
                        ? 'border-amber-400/40 bg-zinc-900'
                        : 'border-dashed border-zinc-800 bg-zinc-950/60'
                    }`}
                  >
                    {p ? (
                      <>
                        <div className="flex items-center gap-3">
                          <span className="text-xl">{avatarEmoji(p.avatar)}</span>
                          <div>
                            <div className="flex items-center gap-1.5 text-sm font-bold text-white">
                              {p.name}
                              {p.id === view.myId && (
                                <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-300">
                                  YOU
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-emerald-400">Ready at table</div>
                          </div>
                        </div>
                        <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                      </>
                    ) : (
                      <div className="flex items-center gap-3 text-xs font-semibold text-zinc-500">
                        <span className="flex h-7 w-7 items-center justify-center rounded-full border border-zinc-800 bg-zinc-900 text-[11px]">
                          {slotIdx + 1}
                        </span>
                        Searching for player (AI fallback ready)…
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <OnlineChatPanel messages={chatMessages} myId={view.myId} onSend={onSendChat} />
          </div>
        </div>
      </div>
    );
  }

  // ==================== INSIDE PRIVATE ONLINE ROOM LOBBY ====================
  const me = view.players.find((p) => p.id === view.myId);
  const isHost = Boolean(me?.isHost);
  const inviteUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/?room=${view.roomCode}` : view.roomCode;

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-y-auto bg-gradient-to-br from-[#07080d] via-[#0f121b] to-[#08090f] px-3 py-4 text-slate-100 sm:px-4 sm:py-8">
      <div className="relative z-10 my-auto w-full max-w-5xl rounded-[2rem] border border-zinc-800 bg-[#12141e]/95 p-4 shadow-2xl sm:rounded-[2.2rem] sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.2em] text-amber-400">
              <Crown className="h-3.5 w-3.5" />
              UNO Master Private Room
            </div>
            <h1 className="mt-1 font-serif text-2xl font-bold text-white sm:text-3xl">
              Room Lobby ({view.players.length}/{view.settings.maxPlayers})
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenSettings}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-bold text-zinc-200 hover:bg-zinc-800"
            >
              <Settings className="h-4 w-4 text-amber-400" />
              Audio
            </button>
            <button
              type="button"
              onClick={() => onOpenRules(view.settings.mode)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-bold text-zinc-200 hover:bg-zinc-800"
            >
              <BookOpen className="h-4 w-4 text-emerald-400" />
              Rules
            </button>
            <button
              type="button"
              onClick={onLeaveRoom}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs font-bold text-rose-300 hover:bg-rose-500/25"
            >
              <LogOut className="h-4 w-4" />
              Leave
            </button>
          </div>
        </div>

        {/* Share Code Banner */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/90 p-4">
          <div>
            <div className="flex items-center text-xs font-extrabold uppercase tracking-wider text-amber-400">
              Room Code
              <RuleHelpTip
                title="Shareable Room Code"
                description="Share this 6-letter code or invite link so friends can join this private table."
              />
            </div>
            <div className="mt-1 font-mono text-3xl font-black tracking-[0.25em] text-white">
              {view.roomCode}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => copyText(view.roomCode, 'code')}
              className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-2.5 text-xs font-bold text-slate-100 hover:bg-zinc-800"
            >
              {copiedType === 'code' ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
              {copiedType === 'code' ? 'Copied!' : 'Copy Code'}
            </button>
            <button
              type="button"
              onClick={() => copyText(inviteUrl, 'link')}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-extrabold text-zinc-950 shadow hover:bg-amber-400"
            >
              {copiedType === 'link' ? <Check className="h-4 w-4" /> : <Link2 className="h-4 w-4" />}
              {copiedType === 'link' ? 'Link Copied!' : 'Copy Invite Link'}
            </button>
          </div>
        </div>

        {errorMsg && (
          <div className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-2 text-xs font-semibold text-rose-300">
            {errorMsg}
          </div>
        )}

        <div className="mt-5 grid gap-5 lg:grid-cols-3">
          {/* Left: Players & Add Bot */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-extrabold text-white">
                <Users className="h-4 w-4 text-amber-400" />
                Players ({view.players.length}/{view.settings.maxPlayers})
              </div>
              {isHost && view.players.length < view.settings.maxPlayers && (
                <button
                  type="button"
                  onClick={onAddBot}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-extrabold text-zinc-950 hover:bg-amber-400"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <Bot className="h-3.5 w-3.5" />
                  Add Bot
                </button>
              )}
            </div>

            <div className="mt-3 max-h-64 space-y-2 overflow-y-auto pr-1">
              {view.players.map((p) => (
                <div
                  key={p.id}
                  className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 ${
                    p.id === view.myId
                      ? 'border-amber-400/50 bg-zinc-900'
                      : 'border-zinc-800 bg-zinc-950/75'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-xl">{avatarEmoji(p.avatar)}</span>
                    <div>
                      <div className="flex items-center gap-1.5 text-sm font-bold text-white">
                        {p.name}
                        {p.id === view.myId && (
                          <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-300">
                            YOU
                          </span>
                        )}
                        {p.isHost && <Crown className="h-3.5 w-3.5 text-amber-400" />}
                        {p.isBot && (
                          <span className="rounded bg-violet-500/20 px-1.5 py-0.5 text-[10px] font-bold text-violet-300">
                            BOT
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-zinc-400">
                        {p.wins > 0 ? `${p.wins} win${p.wins === 1 ? '' : 's'}` : p.isBot ? 'AI Bot' : 'Ready'}
                      </div>
                    </div>
                  </div>

                  {isHost && p.id !== view.myId && (
                    <button
                      type="button"
                      onClick={() => onRemovePlayer(p.id)}
                      className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-800 hover:text-rose-400"
                      title="Remove player"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Center: Settings */}
          <div className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={!isHost}
                onClick={() => onUpdateSettings({ mode: 'classic' })}
                className={`rounded-xl border p-3 text-left transition ${
                  view.settings.mode === 'classic'
                    ? 'border-sky-400 bg-zinc-900 shadow-sm'
                    : 'border-zinc-800 bg-zinc-950/60 hover:bg-zinc-900'
                }`}
              >
                <div className="flex items-center gap-1.5 text-sm font-extrabold text-white">
                  <Sparkles className="h-4 w-4 text-sky-400" />
                  Classic UNO
                </div>
                <div className="mt-0.5 text-[11px] text-zinc-400">108-card original</div>
              </button>

              <button
                type="button"
                disabled={!isHost}
                onClick={() => onUpdateSettings({ mode: 'no_mercy' })}
                className={`rounded-xl border p-3 text-left transition ${
                  view.settings.mode === 'no_mercy'
                    ? 'border-rose-400 bg-zinc-900 shadow-sm'
                    : 'border-zinc-800 bg-zinc-950/60 hover:bg-zinc-900'
                }`}
              >
                <div className="flex items-center gap-1.5 text-sm font-extrabold text-white">
                  <Flame className="h-4 w-4 text-rose-400" />
                  UNO No Mercy
                </div>
                <div className="mt-0.5 text-[11px] text-zinc-400">+6, +10, 7-0 & 25 KO</div>
              </button>
            </div>

            <div className="rounded-xl border border-zinc-800 bg-zinc-950/80 p-3">
              <div className="flex items-center justify-between text-xs font-extrabold text-zinc-300">
                <span>Starting Cards</span>
                <span className="text-amber-400">{view.settings.startingCards} cards</span>
              </div>
              <input
                type="range"
                min={3}
                max={15}
                disabled={!isHost}
                value={view.settings.startingCards}
                onChange={(e) => onUpdateSettings({ startingCards: Number(e.target.value) })}
                className="mt-2 w-full accent-amber-400"
              />
            </div>

            <div className="rounded-xl border border-zinc-800 bg-zinc-950/80 p-3">
              <div className="flex items-center justify-between text-xs font-extrabold text-zinc-300">
                <span>Max Players</span>
                <span className="text-amber-400">Max {view.settings.maxPlayers}</span>
              </div>
              <input
                type="range"
                min={Math.max(2, view.players.length)}
                max={10}
                disabled={!isHost}
                value={view.settings.maxPlayers}
                onChange={(e) => onUpdateSettings({ maxPlayers: Number(e.target.value) })}
                className="mt-2 w-full accent-amber-400"
              />
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs font-bold text-zinc-200">
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950/80 px-3 py-2">
                <span>Stack Draws</span>
                <input
                  type="checkbox"
                  disabled={!isHost}
                  checked={view.settings.stackingEnabled}
                  onChange={(e) => onUpdateSettings({ stackingEnabled: e.target.checked })}
                  className="h-4 w-4 accent-amber-400"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950/80 px-3 py-2">
                <span>7-0 Swap</span>
                <input
                  type="checkbox"
                  disabled={!isHost}
                  checked={view.settings.sevenZeroRule}
                  onChange={(e) => onUpdateSettings({ sevenZeroRule: e.target.checked })}
                  className="h-4 w-4 accent-amber-400"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950/80 px-3 py-2">
                <span>Draw Until Play</span>
                <input
                  type="checkbox"
                  disabled={!isHost}
                  checked={view.settings.drawUntilPlayable}
                  onChange={(e) => onUpdateSettings({ drawUntilPlayable: e.target.checked })}
                  className="h-4 w-4 accent-amber-400"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950/80 px-3 py-2">
                <span>25-Card KO</span>
                <input
                  type="checkbox"
                  disabled={!isHost}
                  checked={view.settings.mercyLimit > 0}
                  onChange={(e) => onUpdateSettings({ mercyLimit: e.target.checked ? 25 : 0 })}
                  className="h-4 w-4 accent-amber-400"
                />
              </label>
            </div>

            {view.players.some((p) => p.isBot) && (
              <div className="rounded-xl border border-zinc-800 bg-zinc-950/80 p-3">
                <div className="flex items-center justify-between text-xs font-extrabold text-zinc-300">
                  <span>Bot Difficulty</span>
                  <div className="flex gap-1">
                    {(['easy', 'medium', 'hard'] as BotDifficulty[]).map((d) => (
                      <button
                        key={d}
                        type="button"
                        disabled={!isHost}
                        onClick={() => onUpdateSettings({ botDifficulty: d })}
                        className={`rounded-lg px-2 py-1 text-[11px] font-bold capitalize transition ${
                          view.settings.botDifficulty === d
                            ? 'bg-amber-500 text-zinc-950'
                            : 'bg-zinc-900 text-zinc-400 hover:bg-zinc-800'
                        }`}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right: Live Room Chat */}
          <OnlineChatPanel messages={chatMessages} myId={view.myId} onSend={onSendChat} />
        </div>

        <div className="mt-6">
          {isHost ? (
            <button
              type="button"
              disabled={view.players.length < 2}
              onClick={onStartMatch}
              className="flex w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-500 py-4 text-base font-extrabold text-zinc-950 shadow-xl transition hover:brightness-105 disabled:opacity-45"
            >
              <Play className="h-5 w-5 fill-zinc-950" />
              Deal {view.settings.startingCards} Cards & Play!
            </button>
          ) : (
            <div className="rounded-2xl border border-zinc-800 bg-zinc-950 py-3.5 text-center text-sm font-semibold text-zinc-400">
              Waiting for the host to start the match…
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
