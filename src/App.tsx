import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CardColor,
  ChatMessage,
  ClientGameView,
  GameMode,
  ReactionPayload,
  RoomSettings,
  UnoCard,
} from '../shared/types';
import { needsCasterColorChoice } from '../shared/unoEngine';
import {
  cgGameplayStart,
  cgGameplayStop,
  cgHappyTime,
  cgRequestMidgameAd,
  forceLandscapeFullscreen,
  initCrazyGames,
} from './lib/crazyGames';
import { clearSession, getSocket, loadSession, saveSession } from './lib/socket';
import { loadPrefs, savePrefs, UserPreferences } from './lib/settings';
import { sfx } from './lib/sound';
import { UnoCanvas3D } from './three/UnoCanvas3D';
import { SeatScreenPos } from './three/UnoScene3D';
import { UnoMasterIntro } from './components/UnoMasterIntro';
import { LobbyScreen } from './components/LobbyScreen';
import { GameHUD } from './components/GameHUD';
import { SettingsModal } from './components/SettingsModal';
import { ReadyDealOverlay } from './components/ReadyDealOverlay';
import { ColorPickerModal } from './components/ColorPickerModal';
import { SwapTargetModal } from './components/SwapTargetModal';
import { RouletteModal } from './components/RouletteModal';
import { RulesModal } from './components/RulesModal';
import { WinnerModal } from './components/WinnerModal';
import { UnoGuideModal } from './components/UnoGuideModal';
import { PortraitLandscapeGate } from './components/PortraitLandscapeGate';

export const App: React.FC = () => {
  const [showIntro, setShowIntro] = useState(true);
  const [prefs, setPrefs] = useState<UserPreferences>(() => loadPrefs());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);

  const [connected, setConnected] = useState(false);
  const [pingMs, setPingMs] = useState<number | null>(null);
  const [view, setView] = useState<ClientGameView | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatOpen, setChatOpen] = useState(false);
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pendingWildCard, setPendingWildCard] = useState<UnoCard | null>(null);
  const [pendingPlayCardId, setPendingPlayCardId] = useState<string | null>(null);
  const [syncingAction, setSyncingAction] = useState(false);
  const [rulesMode, setRulesMode] = useState<GameMode | null>(null);
  const [seatPositions, setSeatPositions] = useState<SeatScreenPos[]>([]);
  const [reactions, setReactions] = useState<ReactionPayload[]>([]);
  const [cameraPreset, setCameraPreset] = useState<'cozy' | 'top'>(() => loadPrefs().defaultCamera);

  const [showReadyDeal, setShowReadyDeal] = useState(false);
  const [dealSignal, setDealSignal] = useState(0);

  const lastCueIdRef = useRef<string | null>(null);
  const prevPhaseRef = useRef<'lobby' | 'playing' | 'finished' | null>(null);
  const prevTurnPlayerRef = useRef<string | null>(null);
  const prevViewRef = useRef<ClientGameView | null>(null);
  const drawLockRef = useRef(false);
  const syncTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const chatOpenRef = useRef(false);
  chatOpenRef.current = chatOpen;

  const initialJoinCode = useMemo(() => {
    if (typeof window === 'undefined') return '';
    const params = new URLSearchParams(window.location.search);
    return (params.get('room') ?? '').toUpperCase().slice(0, 8);
  }, []);

  const showError = useCallback((msg: string) => {
    setErrorMsg(msg);
    setTimeout(() => {
      setErrorMsg((prev) => (prev === msg ? null : prev));
    }, 3500);
  }, []);

  useEffect(() => {
    void initCrazyGames();
  }, []);

  useEffect(() => {
    sfx.syncPreferences({
      sfxEnabled: prefs.sfxEnabled,
      voiceEnabled: prefs.voiceEnabled,
      musicEnabled: prefs.musicEnabled,
      musicVolume: prefs.musicVolume,
    });
  }, [prefs]);

  // Force landscape & fullscreen on mobile / CrazyGames interaction
  useEffect(() => {
    const onFirstGesture = () => {
      sfx.unlock();
      const isTouch =
        (window.matchMedia?.('(pointer: coarse)')?.matches ?? false) || window.innerWidth < 1024;
      if (isTouch) {
        void forceLandscapeFullscreen();
      }
    };
    window.addEventListener('click', onFirstGesture);
    window.addEventListener('touchend', onFirstGesture, { passive: true });
    return () => {
      window.removeEventListener('click', onFirstGesture);
      window.removeEventListener('touchend', onFirstGesture);
    };
  }, []);

  const handleUpdatePrefs = (next: UserPreferences) => {
    setPrefs(next);
    savePrefs(next);
    setCameraPreset(next.defaultCamera);
  };

  useEffect(() => {
    const socket = getSocket();

    const onConnect = () => {
      setConnected(true);
      const saved = loadSession();
      if (saved && saved.roomCode && saved.playerId) {
        socket.emit(
          'join_room',
          {
            code: saved.roomCode,
            name: saved.name,
            avatar: saved.avatar,
            reconnectPlayerId: saved.playerId,
          },
          (res: { ok: boolean }) => {
            if (!res.ok) clearSession();
          },
        );
      }
    };

    const onDisconnect = () => {
      setConnected(false);
      setPingMs(null);
    };

    const measurePing = () => {
      if (!socket.connected) return;
      const sentAt = performance.now();
      socket.emit('ping_check', sentAt, () => {
        setPingMs(Math.max(1, Math.round(performance.now() - sentAt)));
      });
    };
    const pingTimer = setInterval(measurePing, 3000);
    if (socket.connected) measurePing();

    const onGameState = (nextView: ClientGameView) => {
      const prevView = prevViewRef.current;
      if (
        prevView &&
        nextView.roomCode === prevView.roomCode &&
        nextView.phase === prevView.phase &&
        nextView.stateVersion > 0 &&
        prevView.stateVersion > 0 &&
        nextView.stateVersion < prevView.stateVersion
      ) {
        return;
      }

      const prevPhase = prevPhaseRef.current;
      const prevTurnPlayer = prevTurnPlayerRef.current;
      prevPhaseRef.current = nextView.phase;
      prevTurnPlayerRef.current = nextView.currentPlayerId;
      prevViewRef.current = nextView;

      drawLockRef.current = false;
      setSyncingAction(false);
      setPendingPlayCardId(null);
      if (syncTimeoutRef.current) {
        clearTimeout(syncTimeoutRef.current);
        syncTimeoutRef.current = null;
      }

      setView(nextView);
      if (Array.isArray(nextView.chatMessages)) {
        setChatMessages(nextView.chatMessages);
      }

      setPendingWildCard((prev) => {
        if (!prev) return null;
        if (nextView.phase !== 'playing' || nextView.currentPlayerId !== nextView.myId) return null;
        return nextView.myHand.some((c) => c.id === prev.id) ? prev : null;
      });

      if (nextView.phase === 'playing' && prevPhase !== 'playing') {
        cgGameplayStart();
        if (nextView.turnNumber <= 1) {
          setShowReadyDeal(true);
        }
      } else if (nextView.phase !== 'playing' && prevPhase === 'playing') {
        cgGameplayStop();
        if (nextView.phase === 'finished' && nextView.winnerId === nextView.myId) {
          cgHappyTime();
        }
      } else if (
        nextView.phase === 'playing' &&
        nextView.currentPlayerId === nextView.myId &&
        prevTurnPlayer !== nextView.myId
      ) {
        sfx.yourTurnChime();
      }

      if (nextView.lastCue && nextView.lastCue.id !== lastCueIdRef.current) {
        lastCueIdRef.current = nextView.lastCue.id;
        sfx.announceCue(nextView.lastCue, nextView);
      }
    };

    const onChatMessage = (msg: ChatMessage) => {
      setChatMessages((prev) => [...prev.slice(-39), msg]);
      if (!chatOpenRef.current && !msg.isSystem && msg.playerId !== prevViewRef.current?.myId) {
        setUnreadChatCount((n) => n + 1);
      }
    };

    const onReaction = (rx: ReactionPayload) => {
      sfx.reaction();
      setReactions((prev) => [...prev.slice(-12), rx]);
      setTimeout(() => {
        setReactions((prev) => prev.filter((item) => item.id !== rx.id));
      }, 3200);
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('game_state', onGameState);
    socket.on('chat_message', onChatMessage);
    socket.on('reaction', onReaction);

    if (socket.connected) onConnect();

    return () => {
      clearInterval(pingTimer);
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('game_state', onGameState);
      socket.off('chat_message', onChatMessage);
      socket.off('reaction', onReaction);
    };
  }, []);

  const handleCreateSinglePlayer = (
    name: string,
    avatar: string,
    botCount: number,
    settings: RoomSettings,
  ) => {
    sfx.unlock();
    void forceLandscapeFullscreen();
    getSocket().emit(
      'create_single_player',
      { name, avatar, botCount, settings },
      (res: { ok: boolean; roomCode?: string; playerId?: string; error?: string }) => {
        if (!res.ok || !res.roomCode || !res.playerId) {
          showError(res.error ?? 'Could not start single player.');
          return;
        }
        saveSession({ roomCode: res.roomCode, playerId: res.playerId, name, avatar });
      },
    );
  };

  const handleFindRandomMatch = (name: string, avatar: string, mode: GameMode) => {
    sfx.unlock();
    void forceLandscapeFullscreen();
    getSocket().emit(
      'find_random_match',
      { name, avatar, mode },
      (res: { ok: boolean; roomCode?: string; playerId?: string; error?: string }) => {
        if (!res.ok || !res.roomCode || !res.playerId) {
          showError(res.error ?? 'Could not join matchmaking.');
          return;
        }
        saveSession({ roomCode: res.roomCode, playerId: res.playerId, name, avatar });
      },
    );
  };

  const handleStartRandomNow = () => {
    sfx.unlock();
    getSocket().emit('start_random_now', (res: { ok: boolean; error?: string }) => {
      if (!res.ok && res.error) showError(res.error);
    });
  };

  const handleCreateRoom = (name: string, avatar: string, mode: GameMode) => {
    sfx.unlock();
    void forceLandscapeFullscreen();
    getSocket().emit(
      'create_room',
      { name, avatar, mode },
      (res: { ok: boolean; roomCode?: string; playerId?: string; error?: string }) => {
        if (!res.ok || !res.roomCode || !res.playerId) {
          showError(res.error ?? 'Could not create room.');
          return;
        }
        saveSession({ roomCode: res.roomCode, playerId: res.playerId, name, avatar });
      },
    );
  };

  const handleJoinRoom = (code: string, name: string, avatar: string) => {
    sfx.unlock();
    void forceLandscapeFullscreen();
    getSocket().emit(
      'join_room',
      { code, name, avatar },
      (res: { ok: boolean; roomCode?: string; playerId?: string; error?: string }) => {
        if (!res.ok || !res.roomCode || !res.playerId) {
          showError(res.error ?? 'Could not join room.');
          return;
        }
        saveSession({ roomCode: res.roomCode, playerId: res.playerId, name, avatar });
      },
    );
  };

  const handleUpdateSettings = (patch: Partial<RoomSettings>) => {
    getSocket().emit('update_settings', patch, (res: { ok: boolean; error?: string }) => {
      if (!res.ok && res.error) showError(res.error);
    });
  };

  const handleAddBot = () => {
    getSocket().emit('add_bot', (res: { ok: boolean; error?: string }) => {
      if (!res.ok && res.error) showError(res.error);
    });
  };

  const handleRemovePlayer = (id: string) => {
    getSocket().emit('remove_player', id, (res: { ok: boolean; error?: string }) => {
      if (!res.ok && res.error) showError(res.error);
    });
  };

  const handleStartMatch = () => {
    sfx.unlock();
    const doStart = () => {
      getSocket().emit('start_match', (res: { ok: boolean; error?: string }) => {
        if (!res.ok && res.error) showError(res.error);
      });
    };
    if (view?.phase === 'finished') {
      cgRequestMidgameAd(
        (muted) => {
          sfx.syncPreferences({
            sfxEnabled: !muted && prefs.sfxEnabled,
            voiceEnabled: !muted && prefs.voiceEnabled,
            musicEnabled: !muted && prefs.musicEnabled,
            musicVolume: prefs.musicVolume,
          });
        },
        doStart,
      );
    } else {
      doStart();
    }
  };

  const beginActionSync = useCallback((cardId: string | null = null) => {
    setSyncingAction(true);
    setPendingPlayCardId(cardId);
    if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current);
    syncTimeoutRef.current = setTimeout(() => {
      syncTimeoutRef.current = null;
      drawLockRef.current = false;
      setSyncingAction(false);
      setPendingPlayCardId(null);
      getSocket().emit('request_sync');
    }, 6000);
  }, []);

  const endActionSync = useCallback(() => {
    if (syncTimeoutRef.current) {
      clearTimeout(syncTimeoutRef.current);
      syncTimeoutRef.current = null;
    }
    drawLockRef.current = false;
    setSyncingAction(false);
    setPendingPlayCardId(null);
  }, []);

  const handleLeaveRoom = () => {
    cgGameplayStop();
    getSocket().emit('leave_room');
    clearSession();
    prevPhaseRef.current = null;
    prevTurnPlayerRef.current = null;
    prevViewRef.current = null;
    endActionSync();
    setShowReadyDeal(false);
    setChatOpen(false);
    setUnreadChatCount(0);
    setChatMessages([]);
    setView(null);
    setPendingWildCard(null);
  };

  const playCard = useCallback(
    (cardId: string, chosenColor?: CardColor) => {
      if (syncingAction) return;
      beginActionSync(cardId);
      getSocket().emit('play_card', { cardId, chosenColor }, (res: { ok: boolean; error?: string }) => {
        if (!res.ok) {
          endActionSync();
          if (res.error) showError(res.error);
        }
      });
    },
    [syncingAction, beginActionSync, endActionSync, showError],
  );

  const handleCardClick = useCallback(
    (card: UnoCard) => {
      if (!view || view.phase !== 'playing' || showReadyDeal || syncingAction || pendingWildCard) return;
      if (view.currentPlayerId !== view.myId) {
        showError('Wait for your turn!');
        return;
      }
      if (!view.playableCardIds.includes(card.id)) {
        showError('That card does not match the active color, value, or draw stack.');
        return;
      }
      if (needsCasterColorChoice(card)) {
        setPendingWildCard(card);
        return;
      }
      playCard(card.id);
    },
    [view, showReadyDeal, syncingAction, pendingWildCard, playCard, showError],
  );

  const handleDrawClick = useCallback(() => {
    if (!view || view.phase !== 'playing' || showReadyDeal || syncingAction) return;
    if (view.currentPlayerId !== view.myId) return;
    if (view.pendingAction || drawLockRef.current) return;
    drawLockRef.current = true;
    beginActionSync(null);
    getSocket().emit('draw_card', (res: { ok: boolean; error?: string }) => {
      if (!res.ok) {
        endActionSync();
        if (res.error) showError(res.error);
      }
    });
  }, [view, showReadyDeal, syncingAction, beginActionSync, endActionSync, showError]);

  const handlePlayDrawnCard = (cardId: string) => {
    if (syncingAction) return;
    const card = view?.myHand.find((c) => c.id === cardId);
    if (!card) return;
    if (needsCasterColorChoice(card)) {
      setPendingWildCard(card);
      return;
    }
    playCard(card.id);
  };

  const handleKeepDrawnCard = () => {
    if (syncingAction) return;
    const pending = view?.pendingAction;
    if (pending?.type === 'drawn_card_decision' && pending.playerId === view?.myId) {
      beginActionSync(null);
      getSocket().emit('keep_drawn_card', (res: { ok: boolean; error?: string }) => {
        if (!res.ok) {
          endActionSync();
          if (res.error) showError(res.error);
        }
      });
    }
  };

  const handleCallUno = () => {
    getSocket().emit('call_uno', (res: { ok: boolean; error?: string }) => {
      if (!res.ok && res.error) showError(res.error);
    });
  };

  const handleCatchUno = (targetId: string) => {
    getSocket().emit('catch_uno', targetId, (res: { ok: boolean; error?: string }) => {
      if (!res.ok && res.error) showError(res.error);
    });
  };

  const handleChooseSwapTarget = (targetId: string) => {
    getSocket().emit('choose_swap_target', targetId, (res: { ok: boolean; error?: string }) => {
      if (!res.ok && res.error) showError(res.error);
    });
  };

  const handleResolveRoulette = (color: CardColor) => {
    getSocket().emit('resolve_color_roulette', color, (res: { ok: boolean; error?: string }) => {
      if (!res.ok && res.error) showError(res.error);
    });
  };

  const handleSendReaction = (emoji: string, text: string) => {
    getSocket().emit('send_reaction', { emoji, text });
  };

  const handleSendChat = (text: string) => {
    getSocket().emit('send_chat', text, (res: { ok: boolean; error?: string }) => {
      if (!res.ok && res.error) showError(res.error);
    });
  };

  const handleToggleChat = () => {
    setChatOpen((prev) => {
      const next = !prev;
      if (next) setUnreadChatCount(0);
      return next;
    });
  };

  const handleDealStart = useCallback(() => {
    setDealSignal((n) => n + 1);
  }, []);

  const handleReadyComplete = useCallback(() => {
    setShowReadyDeal(false);
  }, []);

  if (!view || view.phase === 'lobby') {
    return (
      <>
        <PortraitLandscapeGate />
        <LobbyScreen
          view={view}
          chatMessages={chatMessages}
          prefs={prefs}
          initialJoinCode={initialJoinCode}
          connected={connected}
          pingMs={pingMs}
          errorMsg={errorMsg}
          onCreateSinglePlayer={handleCreateSinglePlayer}
          onFindRandomMatch={handleFindRandomMatch}
          onStartRandomNow={handleStartRandomNow}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
          onUpdateSettings={handleUpdateSettings}
          onAddBot={handleAddBot}
          onRemovePlayer={handleRemovePlayer}
          onStartMatch={handleStartMatch}
          onLeaveRoom={handleLeaveRoom}
          onSendChat={handleSendChat}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenRules={(m) => setRulesMode(m)}
          onOpenAssistant={() => setAssistantOpen(true)}
        />
        {settingsOpen && (
          <SettingsModal
            prefs={prefs}
            onChange={handleUpdatePrefs}
            onClose={() => setSettingsOpen(false)}
          />
        )}
        {rulesMode && <RulesModal mode={rulesMode} onClose={() => setRulesMode(null)} />}
        {assistantOpen && (
          <UnoGuideModal
            mode={view?.settings.mode ?? 'no_mercy'}
            view={view}
            onClose={() => setAssistantOpen(false)}
          />
        )}
        {showIntro && !initialJoinCode && (
          <UnoMasterIntro
            onDone={() => {
              sfx.unlock();
              setShowIntro(false);
            }}
          />
        )}
      </>
    );
  }

  const me = view.players.find((p) => p.id === view.myId);
  const activeOpponents = view.players.filter(
    (p) => p.id !== view.myId && !p.eliminated && p.finishedPlace === null,
  );
  const activeCount = view.players.filter((p) => !p.eliminated && p.finishedPlace === null).length;
  const pendingAction = view.pendingAction;
  const swapPending =
    pendingAction?.type === 'choose_swap_target' &&
    pendingAction.playerId === view.myId;
  const roulettePending =
    pendingAction?.type === 'color_roulette' &&
    pendingAction.targetPlayerId === view.myId;
  const rouletteCasterName =
    pendingAction?.type === 'color_roulette'
      ? view.players.find((p) => p.id === pendingAction.playedById)?.name ?? 'Opponent'
      : '';
  const winner = view.winnerId ? view.players.find((p) => p.id === view.winnerId) ?? null : null;

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#090b12]">
      <PortraitLandscapeGate />
      <UnoCanvas3D
        view={view}
        cameraPreset={cameraPreset}
        highlightPlayable={prefs.highlightPlayable}
        graphicsQuality={prefs.graphicsQuality}
        pendingCardId={pendingPlayCardId}
        dealSignal={dealSignal}
        onCardClick={handleCardClick}
        onDrawClick={handleDrawClick}
        onSeatPositions={setSeatPositions}
      />

      <GameHUD
        view={view}
        seatPositions={seatPositions}
        reactions={reactions}
        chatMessages={chatMessages}
        unreadChatCount={unreadChatCount}
        chatOpen={chatOpen}
        cameraPreset={cameraPreset}
        pingMs={pingMs}
        syncingAction={syncingAction}
        onToggleChat={handleToggleChat}
        onSendChat={handleSendChat}
        onToggleCamera={() => setCameraPreset((p) => (p === 'cozy' ? 'top' : 'cozy'))}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenRules={() => setRulesMode(view.settings.mode)}
        onOpenAssistant={() => setAssistantOpen(true)}
        onLeaveRoom={handleLeaveRoom}
        onDrawCard={handleDrawClick}
        onPlayDrawnCard={handlePlayDrawnCard}
        onKeepDrawnCard={handleKeepDrawnCard}
        onCallUno={handleCallUno}
        onCatchUno={handleCatchUno}
        onSendReaction={handleSendReaction}
      />

      {showReadyDeal && (
        <ReadyDealOverlay
          startingCards={view.settings.startingCards}
          playerCount={view.players.length}
          onDealStart={handleDealStart}
          onComplete={handleReadyComplete}
        />
      )}

      {errorMsg && (
        <div className="pointer-events-none fixed left-1/2 top-16 z-40 -translate-x-1/2 rounded-2xl border border-rose-500/50 bg-rose-950/95 px-4 py-2 text-xs font-bold text-rose-200 shadow-xl">
          {errorMsg}
        </div>
      )}

      {pendingWildCard && (
        <ColorPickerModal
          card={pendingWildCard}
          myHand={view.myHand}
          activePlayerCount={activeCount}
          onSelect={(color) => {
            const cardId = pendingWildCard.id;
            setPendingWildCard(null);
            playCard(cardId, color);
          }}
          onCancel={() => setPendingWildCard(null)}
        />
      )}

      {swapPending && (
        <SwapTargetModal opponents={activeOpponents} onSelect={handleChooseSwapTarget} />
      )}

      {roulettePending && (
        <RouletteModal playedByName={rouletteCasterName} onSelect={handleResolveRoulette} />
      )}

      {settingsOpen && (
        <SettingsModal
          prefs={prefs}
          onChange={handleUpdatePrefs}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {rulesMode && <RulesModal mode={rulesMode} onClose={() => setRulesMode(null)} />}

      {assistantOpen && (
        <UnoGuideModal
          mode={view.settings.mode}
          view={view}
          onClose={() => setAssistantOpen(false)}
        />
      )}

      {view.phase === 'finished' && (
        <WinnerModal
          winner={winner}
          winReason={view.winReason}
          players={view.players}
          isHost={Boolean(me?.isHost)}
          roomType={view.roomType}
          onPlayAgain={handleStartMatch}
          onBackToLobby={() => getSocket().emit('return_to_lobby')}
          onLeaveRoom={handleLeaveRoom}
        />
      )}
    </div>
  );
};

export default App;
