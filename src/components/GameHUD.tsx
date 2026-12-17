import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Bot,
  Camera,
  Check,
  ChevronDown,
  Copy,
  Crown,
  Flame,
  LogOut,
  Maximize2,
  Menu,
  MessageCircle,
  MessageSquare,
  Minimize2,
  RotateCcw,
  RotateCw,
  Settings,
  Skull,
  Smile,
  Sparkles,
  Trophy,
  Wifi,
  X,
} from 'lucide-react';
import { CardColor, ChatMessage, ClientGameView, ReactionPayload } from '../../shared/types';
import { formatCardName } from '../../shared/unoEngine';
import { forceLandscapeFullscreen } from '../lib/crazyGames';
import { SeatScreenPos } from '../three/UnoScene3D';
import { avatarEmoji } from './LobbyScreen';
import { OnlineChatPanel } from './OnlineChatPanel';

const COLOR_STYLES: Record<CardColor, { dot: string; text: string; label: string }> = {
  red: { dot: 'bg-rose-500 shadow-rose-500/50', text: 'text-rose-400', label: 'Red' },
  yellow: { dot: 'bg-amber-400 shadow-amber-400/50', text: 'text-amber-300', label: 'Yellow' },
  green: { dot: 'bg-emerald-500 shadow-emerald-500/50', text: 'text-emerald-400', label: 'Green' },
  blue: { dot: 'bg-sky-500 shadow-sky-500/50', text: 'text-sky-400', label: 'Blue' },
};

const QUICK_REACTIONS = [
  { emoji: '🔥', text: 'On Fire!' },
  { emoji: '⚡', text: 'Nice Play!' },
  { emoji: '😈', text: 'No Mercy!' },
  { emoji: '😭', text: 'Why +10?!' },
  { emoji: '👀', text: 'Watch Out!' },
  { emoji: '👑', text: 'UNO Master!' },
];

interface Props {
  view: ClientGameView;
  seatPositions: SeatScreenPos[];
  reactions: ReactionPayload[];
  chatMessages: ChatMessage[];
  unreadChatCount: number;
  chatOpen: boolean;
  cameraPreset: 'cozy' | 'top';
  pingMs: number | null;
  syncingAction: boolean;
  onToggleChat: () => void;
  onSendChat: (text: string) => void;
  onToggleCamera: () => void;
  onOpenSettings: () => void;
  onOpenRules: () => void;
  onOpenAssistant: () => void;
  onLeaveRoom: () => void;
  onDrawCard: () => void;
  onPlayDrawnCard: (cardId: string) => void;
  onKeepDrawnCard: () => void;
  onCallUno: () => void;
  onCatchUno: (targetId: string) => void;
  onSendReaction: (emoji: string, text: string) => void;
}

export const GameHUD: React.FC<Props> = ({
  view,
  seatPositions,
  reactions,
  chatMessages,
  unreadChatCount,
  chatOpen,
  cameraPreset,
  pingMs,
  syncingAction,
  onToggleChat,
  onSendChat,
  onToggleCamera,
  onOpenSettings,
  onOpenRules,
  onOpenAssistant,
  onLeaveRoom,
  onDrawCard,
  onPlayDrawnCard,
  onKeepDrawnCard,
  onCallUno,
  onCatchUno,
  onSendReaction,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [showFeed, setShowFeed] = useState(false);
  const [emoteOpen, setEmoteOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1024,
    h: typeof window !== 'undefined' ? window.innerHeight : 768,
  }));

  useEffect(() => {
    const onResize = () => setViewport({ w: window.innerWidth, h: window.innerHeight });
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    window.addEventListener('resize', onResize);
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      window.removeEventListener('resize', onResize);
      document.removeEventListener('fullscreenchange', onFsChange);
    };
  }, []);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    } else {
      void forceLandscapeFullscreen();
    }
  };

  const isCompact = viewport.h < 540 || viewport.w < 780;
  const me = view.players.find((p) => p.id === view.myId);
  const currentTurnPlayer = view.players.find((p) => p.id === view.currentPlayerId);
  const isMyTurn = view.phase === 'playing' && view.currentPlayerId === view.myId;
  const colorMeta = COLOR_STYLES[view.activeColor];

  const drawnPending =
    view.pendingAction?.type === 'drawn_card_decision' &&
    view.pendingAction.playerId === view.myId
      ? view.pendingAction
      : null;
  const drawnDecision = drawnPending
    ? view.myHand.find((c) => c.id === drawnPending.cardId) ?? null
    : null;

  const canPressUno =
    view.phase === 'playing' &&
    me &&
    !me.eliminated &&
    me.finishedPlace === null &&
    !me.saidUno &&
    (me.cardCount === 1 || (me.cardCount === 2 && isMyTurn && view.playableCardIds.length > 0));

  const myLatestReaction = [...reactions].reverse().find((r) => r.playerId === view.myId);

  const copyCode = () => {
    navigator.clipboard?.writeText(view.roomCode).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between overflow-hidden">
      {/* Projected 3D Opponent Badges */}
      <div className="pointer-events-none absolute inset-0">
        {seatPositions.map((pos) => {
          if (!pos.visible) return null;
          const player = view.players.find((p) => p.id === pos.playerId);
          if (!player) return null;
          const isTurn = view.currentPlayerId === player.id && view.phase === 'playing';
          const canCatch = view.canCatchUnoIds.includes(player.id);
          const oppReaction = [...reactions].reverse().find((r) => r.playerId === player.id);

          return (
            <div
              key={player.id}
              style={{
                left: `${Math.max(isCompact ? 62 : 82, Math.min(viewport.w - (isCompact ? 62 : 82), pos.x))}px`,
                top: `${Math.max(isCompact ? 56 : 96, Math.min(viewport.h * 0.46, pos.y))}px`,
                transform: 'translate(-50%, -100%)',
              }}
              className="absolute flex flex-col items-center gap-1"
            >
              {oppReaction && (
                <div className="animate-bounce rounded-full border border-zinc-700 bg-zinc-900/95 px-2.5 py-0.5 text-xs font-bold text-amber-300 shadow-lg">
                  {oppReaction.emoji} {oppReaction.text}
                </div>
              )}

              <div
                className={`pointer-events-auto flex items-center gap-1.5 rounded-2xl border shadow-lg ${
                  isCompact ? 'px-2 py-1' : 'gap-2 px-2.5 py-1.5'
                } ${
                  player.eliminated
                    ? 'border-zinc-800 bg-zinc-950/75 opacity-55'
                    : player.finishedPlace !== null
                      ? 'border-amber-400/70 bg-zinc-900/95 ring-2 ring-amber-400/35'
                      : isTurn
                        ? 'border-amber-400 bg-zinc-900/95 ring-2 ring-amber-400/40'
                        : 'border-zinc-800 bg-zinc-950/88'
                }`}
              >
                <span className="text-base">{avatarEmoji(player.avatar)}</span>
                <div className="leading-tight">
                  <div className="flex items-center gap-1 text-xs font-extrabold text-white">
                    <span className="max-w-[84px] truncate">{player.name}</span>
                    {player.isHost && <Crown className="h-3 w-3 text-amber-400" />}
                    {player.isBot && <Bot className="h-3 w-3 text-violet-400" />}
                  </div>
                  <div className="text-[10px] font-semibold text-zinc-400">
                    {player.eliminated ? (
                      <span className="inline-flex items-center gap-1 text-rose-400">
                        <Skull className="h-3 w-3" /> Knocked Out
                      </span>
                    ) : player.finishedPlace !== null ? (
                      <span className="inline-flex items-center gap-1 font-extrabold text-amber-400">
                        <Trophy className="h-3 w-3" /> #{player.finishedPlace} Finished!
                      </span>
                    ) : (
                      <span>
                        {player.cardCount} {player.cardCount === 1 ? 'card' : 'cards'}
                        {view.settings.mercyLimit > 0 && player.cardCount >= 18 && (
                          <span className="ml-1 font-bold text-rose-400">
                            /{view.settings.mercyLimit}
                          </span>
                        )}
                      </span>
                    )}
                  </div>
                </div>

                {player.saidUno && player.cardCount === 1 && !player.eliminated && (
                  <span className="rounded-lg bg-gradient-to-r from-amber-400 to-rose-500 px-1.5 py-0.5 text-[10px] font-black text-zinc-950">
                    UNO!
                  </span>
                )}
              </div>

              {canCatch && (
                <button
                  type="button"
                  onClick={() => onCatchUno(player.id)}
                  className="pointer-events-auto animate-pulse rounded-full bg-rose-500 px-3 py-1 text-[11px] font-black text-white shadow-lg transition hover:scale-105"
                >
                  CATCH UNO! (+2)
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Decluttered Top Bar: Compact Status Left + Chat & Menu Dropdown Right */}
      <div
        className={`pointer-events-auto flex items-center justify-between gap-2 ${
          isCompact ? 'px-2.5 pt-1.5' : 'px-4 pt-3'
        }`}
      >
        {/* Minimal Left Status Strip */}
        <div className="flex items-center gap-1.5">
          <div
            className={`flex items-center gap-2 rounded-2xl border border-zinc-800 bg-zinc-950/90 font-bold shadow-lg ${
              isCompact ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1.5 text-xs'
            }`}
          >
            <span className={`h-2.5 w-2.5 rounded-full shadow-sm ${colorMeta.dot}`} />
            <span className={colorMeta.text}>{colorMeta.label}</span>
            <span className="text-zinc-700">|</span>
            {view.direction === 1 ? (
              <span className="inline-flex items-center gap-1 text-zinc-200">
                <RotateCw className="h-3.5 w-3.5 text-amber-400" /> CW
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-zinc-200">
                <RotateCcw className="h-3.5 w-3.5 text-amber-400" /> CCW
              </span>
            )}
            <span className="text-zinc-700">|</span>
            {view.settings.mode === 'no_mercy' ? (
              <span className="inline-flex items-center gap-1 text-rose-400">
                <Flame className="h-3.5 w-3.5" /> No Mercy
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-sky-400">
                <Sparkles className="h-3.5 w-3.5" /> Classic
              </span>
            )}
          </div>

          {pingMs !== null && (
            <div
              className={`hidden items-center gap-1 rounded-2xl border border-zinc-800 bg-zinc-950/90 font-bold shadow-lg sm:flex ${
                isCompact ? 'px-2 py-1 text-[10px]' : 'px-2.5 py-1.5 text-xs'
              }`}
              title="Live Network Latency"
            >
              <Wifi
                className={`h-3 w-3 ${
                  pingMs <= 80
                    ? 'text-emerald-400'
                    : pingMs <= 180
                      ? 'text-amber-400'
                      : 'text-rose-400'
                }`}
              />
              <span className="tabular-nums text-zinc-300">{pingMs}ms</span>
            </div>
          )}
        </div>

        {/* Clean Right Cluster: Chat + Dropdown Menu */}
        <div className="relative flex items-center gap-1.5">
          {view.roomType !== 'single' && (
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onToggleChat();
              }}
              className={`relative inline-flex items-center gap-1.5 rounded-2xl border font-bold shadow-lg transition ${
                chatOpen
                  ? 'border-amber-400 bg-amber-500 text-zinc-950'
                  : 'border-zinc-800 bg-zinc-950/90 text-slate-100 hover:bg-zinc-900'
              } ${isCompact ? 'px-2.5 py-1.5 text-[11px]' : 'px-3 py-2 text-xs'}`}
              title="Online Table Chat"
            >
              <MessageCircle className="h-4 w-4" />
              <span className="hidden sm:inline">Chat</span>
              {unreadChatCount > 0 && !chatOpen && (
                <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-black text-white">
                  {unreadChatCount > 9 ? '9+' : unreadChatCount}
                </span>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-2xl border font-bold shadow-lg transition ${
              menuOpen
                ? 'border-amber-400 bg-zinc-800 text-amber-300'
                : 'border-zinc-800 bg-zinc-950/90 text-slate-100 hover:bg-zinc-900'
            } ${isCompact ? 'px-2.5 py-1.5 text-[11px]' : 'px-3 py-2 text-xs'}`}
          >
            <Menu className="h-4 w-4 text-amber-400" />
            <span>Menu</span>
            <ChevronDown className={`h-3.5 w-3.5 transition ${menuOpen ? 'rotate-180' : ''}`} />
          </button>

          {/* Clean Dropdown Menu */}
          {menuOpen && (
            <div className="absolute right-0 top-full z-40 mt-2 w-56 rounded-2xl border border-zinc-700 bg-[#12141e]/98 p-1.5 text-xs font-bold text-slate-100 shadow-2xl">
              {view.roomType === 'private' && (
                <button
                  type="button"
                  onClick={copyCode}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left hover:bg-zinc-800"
                >
                  <span className="flex items-center gap-2 text-amber-300">
                    {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                    Code: <span className="font-mono">{view.roomCode}</span>
                  </span>
                  <span className="text-[10px] text-zinc-400">{copied ? 'Copied' : 'Copy'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  onToggleCamera();
                  setMenuOpen(false);
                }}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left hover:bg-zinc-800"
              >
                <span className="flex items-center gap-2">
                  <Camera className="h-4 w-4 text-amber-400" />
                  Camera View
                </span>
                <span className="text-[10px] text-zinc-400">
                  {cameraPreset === 'cozy' ? 'Arena 3D' : 'Top View'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  toggleFullscreen();
                  setMenuOpen(false);
                }}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left hover:bg-zinc-800"
              >
                {isFullscreen ? (
                  <Minimize2 className="h-4 w-4 text-amber-400" />
                ) : (
                  <Maximize2 className="h-4 w-4 text-amber-400" />
                )}
                {isFullscreen ? 'Exit Fullscreen' : 'Landscape Fullscreen'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowFeed((s) => !s);
                  setMenuOpen(false);
                }}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left hover:bg-zinc-800"
              >
                <span className="flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-sky-400" />
                  Match Event Log
                </span>
                <span className="text-[10px] text-zinc-400">{showFeed ? 'Hide' : 'Show'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onOpenRules();
                  setMenuOpen(false);
                }}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left hover:bg-zinc-800"
              >
                <BookOpen className="h-4 w-4 text-emerald-400" />
                Card Rules Guide
              </button>

              <button
                type="button"
                onClick={() => {
                  onOpenAssistant();
                  setMenuOpen(false);
                }}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left hover:bg-zinc-800"
              >
                <Bot className="h-4 w-4 text-violet-400" />
                UNO Assistant
              </button>

              <button
                type="button"
                onClick={() => {
                  onOpenSettings();
                  setMenuOpen(false);
                }}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left hover:bg-zinc-800"
              >
                <Settings className="h-4 w-4 text-zinc-300" />
                Settings & Audio
              </button>

              <div className="my-1 border-t border-zinc-800" />

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onLeaveRoom();
                }}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-rose-400 hover:bg-rose-500/15"
              >
                <LogOut className="h-4 w-4" />
                Leave Match
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Center Turn / Stack / Drawn Card Banners */}
      <div
        className={`pointer-events-none fixed left-1/2 z-20 flex w-full max-w-lg -translate-x-1/2 flex-col items-center gap-1 px-4 ${
          isCompact ? 'top-10' : 'top-14 gap-1.5'
        }`}
      >
        {view.pendingDraw > 0 && (
          <div className="animate-pulse rounded-2xl border border-rose-500/70 bg-rose-950/95 px-4 py-1.5 text-center text-white shadow-xl">
            <div className="text-xs font-black uppercase tracking-wider sm:text-sm">
              Incoming +{view.pendingDraw} Draw Stack!
            </div>
            <div className="text-[11px] text-rose-200">
              {isMyTurn
                ? `Stack a +${view.pendingDrawMin}+ card, or click Draw to take ${view.pendingDraw}`
                : `Waiting on ${currentTurnPlayer?.name ?? 'player'}…`}
            </div>
          </div>
        )}

        {view.lastCue?.label && (
          <div className="rounded-full border border-amber-400/40 bg-zinc-950/90 px-3.5 py-0.5 text-[11px] font-extrabold tracking-wider text-amber-300 shadow-md">
            {view.lastCue.label}
          </div>
        )}

        {drawnDecision && (
          <div className="pointer-events-auto flex flex-wrap items-center gap-2.5 rounded-2xl border border-emerald-500/60 bg-zinc-950/95 px-4 py-2 text-slate-100 shadow-xl">
            <span className="text-xs font-semibold">
              <strong className="text-emerald-400">{formatCardName(drawnDecision)}</strong> is playable! Play it now?
            </span>
            <button
              type="button"
              disabled={syncingAction}
              onClick={() => onPlayDrawnCard(drawnDecision.id)}
              className="rounded-xl bg-emerald-500 px-3 py-1.5 text-xs font-extrabold text-zinc-950 shadow transition hover:bg-emerald-400 disabled:opacity-55"
            >
              Yes, Play!
            </button>
            <button
              type="button"
              disabled={syncingAction}
              onClick={onKeepDrawnCard}
              className="rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-bold text-zinc-300 transition hover:bg-zinc-800 disabled:opacity-55"
            >
              Keep & Pass
            </button>
          </div>
        )}
      </div>

      {/* Collapsible Match Event Feed */}
      {showFeed && (
        <div className="pointer-events-auto fixed right-4 top-16 z-30 w-72 rounded-2xl border border-zinc-700 bg-[#12141e]/96 p-3 text-slate-100 shadow-2xl">
          <div className="mb-2 flex items-center justify-between text-xs font-extrabold uppercase tracking-wider text-amber-400">
            <span>Live Match Feed</span>
            <button
              type="button"
              onClick={() => setShowFeed(false)}
              className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-800"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1 text-xs">
            {[...view.logs].reverse().map((log) => (
              <div
                key={log.id}
                className={`rounded-lg px-2.5 py-1.5 ${
                  log.tone === 'danger'
                    ? 'bg-rose-500/15 text-rose-300'
                    : log.tone === 'uno'
                      ? 'bg-amber-500/15 font-bold text-amber-300'
                      : log.tone === 'win'
                        ? 'bg-emerald-500/15 font-bold text-emerald-300'
                        : 'bg-zinc-900 text-zinc-300'
                }`}
              >
                {log.text}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Collapsible Online Chat Drawer (top-right anchored so virtual keyboard on mobile never shifts it away!) */}
      {chatOpen && view.roomType !== 'single' && (
        <div
          className={`pointer-events-auto fixed right-3 z-30 flex w-[min(320px,calc(100vw-24px))] flex-col shadow-2xl sm:right-4 ${
            isCompact ? 'top-12 max-h-[calc(100dvh-64px)]' : 'top-16 max-h-[calc(100dvh-110px)]'
          }`}
        >
          <div className="relative flex min-h-0 flex-1 flex-col">
            <button
              type="button"
              onClick={onToggleChat}
              className="absolute right-2.5 top-2 z-10 rounded-lg p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
              aria-label="Close chat"
            >
              <X className="h-3.5 w-3.5" />
            </button>
            <OnlineChatPanel messages={chatMessages} myId={view.myId} onSend={onSendChat} compact />
          </div>
        </div>
      )}

      <div />

      {/* Slim, Clean Bottom Action Dock */}
      <div
        className={`pointer-events-none flex flex-col items-center ${
          isCompact ? 'gap-1 px-2 pb-1.5' : 'gap-1.5 px-3 pb-3 sm:px-5 sm:pb-4'
        }`}
      >
        {myLatestReaction && (
          <div className="rounded-full border border-zinc-700 bg-zinc-950/95 px-3 py-0.5 text-xs font-bold text-amber-300 shadow-lg">
            You: {myLatestReaction.emoji} {myLatestReaction.text}
          </div>
        )}

        {/* Popover Quick Emotes (opened only when tapping Smile button) */}
        {emoteOpen && (
          <div className="pointer-events-auto flex flex-wrap justify-center gap-1 rounded-2xl border border-zinc-700 bg-zinc-950/95 px-2.5 py-1.5 shadow-xl">
            {QUICK_REACTIONS.map((rx) => (
              <button
                key={rx.text}
                type="button"
                onClick={() => {
                  onSendReaction(rx.emoji, rx.text);
                  setEmoteOpen(false);
                }}
                className="rounded-xl px-2 py-1 text-xs font-bold text-slate-200 transition hover:bg-zinc-800 active:scale-95"
              >
                {rx.emoji} <span className="hidden sm:inline">{rx.text}</span>
              </button>
            ))}
          </div>
        )}

        <div
          className={`pointer-events-auto flex w-full max-w-xl flex-wrap items-center justify-between gap-2 rounded-2xl border border-zinc-800 bg-zinc-950/94 text-slate-100 shadow-2xl ${
            isCompact ? 'px-3 py-1.5' : 'px-4 py-2'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <span className="text-lg">{avatarEmoji(me?.avatar ?? 'crown')}</span>
            <div>
              <div className="flex items-center gap-2 text-xs font-extrabold text-white sm:text-sm">
                {me?.name ?? 'You'}
                {me?.finishedPlace !== null && me?.finishedPlace !== undefined ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-300 ring-1 ring-amber-400/40">
                    <Trophy className="h-3 w-3" /> #{me.finishedPlace} Finished!
                  </span>
                ) : isMyTurn ? (
                  <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-300 ring-1 ring-emerald-400/40">
                    {syncingAction ? 'Syncing…' : 'Your Turn'}
                  </span>
                ) : (
                  <span className="text-xs font-semibold text-zinc-400">
                    Turn: {currentTurnPlayer?.name ?? '…'}
                  </span>
                )}
              </div>
              <div className="text-[11px] font-medium text-zinc-400">
                {me?.eliminated ? (
                  <span className="font-bold text-rose-400">Knocked Out (Mercy Rule)</span>
                ) : me?.finishedPlace !== null && me?.finishedPlace !== undefined ? (
                  <span className="font-semibold text-amber-300">
                    Watching remaining players finish…
                  </span>
                ) : (
                  <>
                    {view.myHand.length} {view.myHand.length === 1 ? 'card' : 'cards'}
                    {view.settings.mercyLimit > 0 && (
                      <span
                        className={`ml-1.5 ${
                          view.myHand.length >= 20 ? 'font-bold text-rose-400' : 'text-zinc-500'
                        }`}
                      >
                        • KO {view.settings.mercyLimit}
                      </span>
                    )}
                    {isMyTurn && (
                      <span className="ml-1.5 font-bold text-amber-300">
                        • {view.playableCardIds.length} playable
                      </span>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setEmoteOpen((v) => !v)}
              className={`rounded-xl border p-2 transition ${
                emoteOpen
                  ? 'border-amber-400 bg-amber-500/20 text-amber-300'
                  : 'border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
              }`}
              title="Quick Emotes"
            >
              <Smile className="h-4 w-4" />
            </button>

            {canPressUno && (
              <button
                type="button"
                onClick={onCallUno}
                className="animate-bounce rounded-xl bg-gradient-to-r from-amber-400 to-rose-500 px-3.5 py-2 text-xs font-black tracking-wider text-zinc-950 shadow-lg transition hover:scale-105"
              >
                SHOUT UNO!
              </button>
            )}

            {me?.saidUno && me.cardCount <= 2 && (
              <span className="rounded-xl border border-amber-500/40 bg-amber-500/15 px-2.5 py-1.5 text-xs font-extrabold text-amber-300">
                UNO Armed!
              </span>
            )}

            <button
              type="button"
              disabled={!isMyTurn || Boolean(view.pendingAction) || syncingAction || me?.finishedPlace !== null}
              onClick={onDrawCard}
              className={`rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                isMyTurn && !view.pendingAction && !syncingAction && me?.finishedPlace === null
                  ? view.pendingDraw > 0
                    ? 'bg-rose-500 text-white shadow-lg hover:bg-rose-600'
                    : 'bg-amber-500 text-zinc-950 shadow hover:bg-amber-400'
                  : 'cursor-not-allowed bg-zinc-900 text-zinc-600'
              }`}
            >
              {syncingAction
                ? 'Sending…'
                : view.pendingDraw > 0
                  ? `Take +${view.pendingDraw}`
                  : view.settings.drawUntilPlayable
                    ? 'Draw Until Play'
                    : 'Draw Card'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
