import {
  acknowledgeDrawnAction,
  buildClientView,
  callUnoAction,
  catchUnoAction,
  chooseSwapTargetAction,
  defaultSettingsForMode,
  drawCardAction,
  keepDrawnCardAction,
  playCardAction,
  resolveColorRouletteAction,
  startGame,
} from '../shared/unoEngine';
import {
  CardColor,
  ChatMessage,
  ClientGameView,
  GameMode,
  GameState,
  Player,
  ReactionPayload,
  RoomSettings,
} from '../shared/types';
import { executeBotTurnStep } from './botAi';

export const MAX_ROOM_PLAYERS = 10;
export const RANDOM_MATCH_MAX_PLAYERS = 4;
export const RANDOM_MATCH_WAIT_MS = 12000;

const BOT_PERSONAS = [
  { name: 'Vortex Bot', avatar: 'flame' },
  { name: 'Shadow Bot', avatar: 'moon' },
  { name: 'Apex Bot', avatar: 'crown' },
  { name: 'Nova Bot', avatar: 'star' },
  { name: 'Titan Bot', avatar: 'bolt' },
  { name: 'Orion Bot', avatar: 'sparkle' },
  { name: 'Blaze Bot', avatar: 'fire' },
  { name: 'Zero Bot', avatar: 'gem' },
];

export interface Room {
  code: string;
  roomType: 'private' | 'random' | 'single';
  matchmakingEndsAt: number | null;
  matchmakingTimer: ReturnType<typeof setTimeout> | null;
  settings: RoomSettings;
  state: GameState;
  chatMessages: ChatMessage[];
  lastChatAt: Map<string, number>;
  socketToPlayer: Map<string, string>;
  playerToSocket: Map<string, string>;
  botTimer: ReturnType<typeof setTimeout> | null;
  createdAt: number;
}

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateRoomCode(): string {
  let out = '';
  for (let i = 0; i < 6; i += 1) {
    out += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return out;
}

export class RoomManager {
  private rooms = new Map<string, Room>();
  private onRoomUpdate: (room: Room) => void;
  private onReaction: (room: Room, reaction: ReactionPayload) => void;
  private onChatMessage: (room: Room, message: ChatMessage) => void;

  constructor(
    onRoomUpdate: (room: Room) => void,
    onReaction: (room: Room, reaction: ReactionPayload) => void,
    onChatMessage: (room: Room, message: ChatMessage) => void,
  ) {
    this.onRoomUpdate = onRoomUpdate;
    this.onReaction = onReaction;
    this.onChatMessage = onChatMessage;
  }

  getRoom(code: string): Room | undefined {
    return this.rooms.get(code.trim().toUpperCase());
  }

  getRoomBySocket(socketId: string): { room: Room; playerId: string } | null {
    for (const room of this.rooms.values()) {
      const playerId = room.socketToPlayer.get(socketId);
      if (playerId) return { room, playerId };
    }
    return null;
  }

  createRoom(
    socketId: string,
    hostName: string,
    avatar: string,
    mode: GameMode = 'classic',
    roomType: Room['roomType'] = 'private',
  ): {
    room: Room;
    playerId: string;
  } {
    let code = generateRoomCode();
    while (this.rooms.has(code)) {
      code = generateRoomCode();
    }

    const playerId = `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const host: Player = {
      id: playerId,
      name: hostName.trim().slice(0, 18) || 'Player 1',
      avatar: avatar || 'crown',
      isBot: false,
      isHost: true,
      connected: true,
      hand: [],
      saidUno: false,
      eliminated: false,
      finishedPlace: null,
      wins: 0,
    };

    const settings = defaultSettingsForMode(mode);
    if (roomType === 'random') {
      settings.maxPlayers = RANDOM_MATCH_MAX_PLAYERS;
    }

    const room: Room = {
      code,
      roomType,
      matchmakingEndsAt: null,
      matchmakingTimer: null,
      settings,
      state: {
        phase: 'lobby',
        players: [host],
        drawPile: [],
        discardPile: [],
        activeColor: 'red',
        direction: 1,
        currentTurnIndex: 0,
        pendingDraw: 0,
        pendingDrawMin: 0,
        pendingAction: null,
        winnerId: null,
        winReason: null,
        rankings: [],
        turnNumber: 0,
        stateVersion: 0,
        logs: [],
        lastCue: null,
      },
      chatMessages: [],
      lastChatAt: new Map(),
      socketToPlayer: new Map([[socketId, playerId]]),
      playerToSocket: new Map([[playerId, socketId]]),
      botTimer: null,
      createdAt: Date.now(),
    };

    this.rooms.set(code, room);
    return { room, playerId };
  }

  createSinglePlayer(
    socketId: string,
    playerName: string,
    avatar: string,
    botCount: number,
    settingsPatch: Partial<RoomSettings> & { mode: GameMode },
  ): { room: Room; playerId: string } {
    const { room, playerId } = this.createRoom(socketId, playerName, avatar, settingsPatch.mode, 'single');
    this.updateSettings(socketId, settingsPatch);

    const clampedBots = Math.max(1, Math.min(MAX_ROOM_PLAYERS - 1, Math.round(botCount)));
    for (let i = 0; i < clampedBots; i += 1) {
      this.appendBot(room);
    }

    this.startMatchInternal(room);
    return { room, playerId };
  }

  findRandomMatch(
    socketId: string,
    playerName: string,
    avatar: string,
    mode: GameMode = 'classic',
  ): { room: Room; playerId: string } {
    // Check if an open 4-player random lobby for this mode is currently waiting
    for (const candidate of this.rooms.values()) {
      if (
        candidate.roomType === 'random' &&
        candidate.settings.mode === mode &&
        candidate.state.phase === 'lobby' &&
        candidate.state.players.length < RANDOM_MATCH_MAX_PLAYERS
      ) {
        const cleanName = playerName.trim().slice(0, 18) || `Player ${candidate.state.players.length + 1}`;
        const playerId = `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
        const joined: Player = {
          id: playerId,
          name: cleanName,
          avatar: avatar || 'bolt',
          isBot: false,
          isHost: false,
          connected: true,
          hand: [],
          saidUno: false,
          eliminated: false,
          finishedPlace: null,
          wins: 0,
        };
        candidate.state.players.push(joined);
        candidate.socketToPlayer.set(socketId, playerId);
        candidate.playerToSocket.set(playerId, socketId);
        this.pushSystemChat(candidate, `${cleanName} joined the table (${candidate.state.players.length}/4)!`);

        if (candidate.state.players.length >= RANDOM_MATCH_MAX_PLAYERS) {
          this.clearMatchmakingTimer(candidate);
          candidate.matchmakingEndsAt = null;
          this.pushSystemChat(candidate, '4 players found! Dealing cards now…');
          this.startMatchInternal(candidate);
        }
        return { room: candidate, playerId };
      }
    }

    // No open random lobby — create one and wait 12s before auto-filling remaining seats with AI bots
    const { room, playerId } = this.createRoom(socketId, playerName, avatar, mode, 'random');
    room.matchmakingEndsAt = Date.now() + RANDOM_MATCH_WAIT_MS;
    this.pushSystemChat(
      room,
      `Searching for ${mode === 'no_mercy' ? 'UNO No Mercy' : 'Classic UNO'} players (up to 4)… Empty seats fill with AI bots automatically!`,
    );

    room.matchmakingTimer = setTimeout(() => {
      room.matchmakingTimer = null;
      if (!this.rooms.has(room.code) || room.state.phase !== 'lobby') return;
      const humans = room.state.players.filter((p) => !p.isBot);
      if (humans.length === 0) {
        this.rooms.delete(room.code);
        return;
      }
      while (room.state.players.length < RANDOM_MATCH_MAX_PLAYERS) {
        this.appendBot(room);
      }
      room.matchmakingEndsAt = null;
      this.pushSystemChat(room, 'Match starting now with AI bots filling open seats!');
      this.startMatchInternal(room);
      this.onRoomUpdate(room);
    }, RANDOM_MATCH_WAIT_MS);

    return { room, playerId };
  }

  startRandomNow(socketId: string): { ok: true; room: Room } | { ok: false; error: string } {
    const found = this.getRoomBySocket(socketId);
    if (!found) return { ok: false, error: 'Not in a room.' };
    const { room } = found;
    if (room.roomType !== 'random' || room.state.phase !== 'lobby') {
      return { ok: false, error: 'Match is not waiting in matchmaking.' };
    }
    this.clearMatchmakingTimer(room);
    room.matchmakingEndsAt = null;
    while (room.state.players.length < RANDOM_MATCH_MAX_PLAYERS) {
      this.appendBot(room);
    }
    this.pushSystemChat(room, 'Starting match with AI bots now!');
    this.startMatchInternal(room);
    return { ok: true, room };
  }

  private pushSystemChat(room: Room, text: string): void {
    const msg: ChatMessage = {
      id: `sys_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      playerId: 'system',
      playerName: 'UNO Master',
      avatar: 'crown',
      text,
      timestamp: Date.now(),
      isSystem: true,
    };
    room.chatMessages.push(msg);
    if (room.chatMessages.length > 40) {
      room.chatMessages = room.chatMessages.slice(-40);
    }
  }

  private appendBot(room: Room): void {
    const existingBots = room.state.players.filter((p) => p.isBot).length;
    const persona = BOT_PERSONAS[existingBots % BOT_PERSONAS.length];
    const botName = existingBots < BOT_PERSONAS.length ? persona.name : `Bot ${existingBots + 1}`;
    const bot: Player = {
      id: `bot_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      name: botName.charAt(0).toUpperCase() + botName.slice(1),
      avatar: persona.avatar,
      isBot: true,
      isHost: false,
      connected: true,
      hand: [],
      saidUno: false,
      eliminated: false,
      finishedPlace: null,
      wins: 0,
    };
    room.state.players.push(bot);
  }

  joinRoom(
    socketId: string,
    codeRaw: string,
    playerName: string,
    avatar: string,
    reconnectPlayerId?: string,
  ): { ok: true; room: Room; playerId: string } | { ok: false; error: string } {
    const code = codeRaw.trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room) {
      return { ok: false, error: 'Room code not found. Double-check the room code!' };
    }

    // Check reconnect by saved playerId
    if (reconnectPlayerId) {
      const existing = room.state.players.find((p) => p.id === reconnectPlayerId && !p.isBot);
      if (existing) {
        const oldSock = room.playerToSocket.get(existing.id);
        if (oldSock) room.socketToPlayer.delete(oldSock);
        existing.connected = true;
        room.socketToPlayer.set(socketId, existing.id);
        room.playerToSocket.set(existing.id, socketId);
        return { ok: true, room, playerId: existing.id };
      }
    }

    if (room.state.phase !== 'lobby') {
      return { ok: false, error: 'Match already in progress! Wait for the current round to finish.' };
    }

    if (room.state.players.length >= room.settings.maxPlayers) {
      return { ok: false, error: `Room is full (max ${room.settings.maxPlayers} players).` };
    }

    const cleanName = playerName.trim().slice(0, 18) || `Player ${room.state.players.length + 1}`;
    const playerId = `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const newPlayer: Player = {
      id: playerId,
      name: cleanName,
      avatar: avatar || 'rose',
      isBot: false,
      isHost: false,
      connected: true,
      hand: [],
      saidUno: false,
      eliminated: false,
      finishedPlace: null,
      wins: 0,
    };

    room.state.players.push(newPlayer);
    room.socketToPlayer.set(socketId, playerId);
    room.playerToSocket.set(playerId, socketId);
    return { ok: true, room, playerId };
  }

  updateSettings(
    socketId: string,
    patch: Partial<RoomSettings>,
  ): { ok: true; room: Room } | { ok: false; error: string } {
    const found = this.getRoomBySocket(socketId);
    if (!found) return { ok: false, error: 'Not in a room.' };
    const { room, playerId } = found;
    const player = room.state.players.find((p) => p.id === playerId);
    if (!player?.isHost) return { ok: false, error: 'Only the host can change settings.' };
    if (room.state.phase !== 'lobby') return { ok: false, error: 'Cannot change settings mid-game.' };

    if (patch.mode && patch.mode !== room.settings.mode) {
      const defaults = defaultSettingsForMode(patch.mode);
      room.settings = {
        ...defaults,
        startingCards: room.settings.startingCards,
        maxPlayers: room.settings.maxPlayers,
        botDifficulty: room.settings.botDifficulty,
      };
    }

    if (typeof patch.startingCards === 'number') {
      room.settings.startingCards = Math.max(3, Math.min(15, Math.round(patch.startingCards)));
    }
    if (typeof patch.maxPlayers === 'number') {
      const minAllowed = Math.max(2, room.state.players.length);
      room.settings.maxPlayers = Math.max(minAllowed, Math.min(MAX_ROOM_PLAYERS, Math.round(patch.maxPlayers)));
    }
    if (typeof patch.drawUntilPlayable === 'boolean') {
      room.settings.drawUntilPlayable = patch.drawUntilPlayable;
    }
    if (typeof patch.stackingEnabled === 'boolean') {
      room.settings.stackingEnabled = patch.stackingEnabled;
    }
    if (typeof patch.sevenZeroRule === 'boolean') {
      room.settings.sevenZeroRule = patch.sevenZeroRule;
    }
    if (typeof patch.mercyLimit === 'number') {
      room.settings.mercyLimit = patch.mercyLimit === 0 ? 0 : Math.max(15, Math.min(35, patch.mercyLimit));
    }
    if (
      patch.botDifficulty === 'easy' ||
      patch.botDifficulty === 'medium' ||
      patch.botDifficulty === 'hard'
    ) {
      room.settings.botDifficulty = patch.botDifficulty;
    }

    return { ok: true, room };
  }

  addBot(socketId: string): { ok: true; room: Room } | { ok: false; error: string } {
    const found = this.getRoomBySocket(socketId);
    if (!found) return { ok: false, error: 'Not in a room.' };
    const { room, playerId } = found;
    const player = room.state.players.find((p) => p.id === playerId);
    if (!player?.isHost) return { ok: false, error: 'Only the host can add bots.' };
    if (room.state.phase !== 'lobby') return { ok: false, error: 'Finish the match before adding bots.' };
    if (room.state.players.length >= room.settings.maxPlayers) {
      return { ok: false, error: `Maximum ${room.settings.maxPlayers} players reached.` };
    }

    const existingBots = room.state.players.filter((p) => p.isBot).length;
    const persona = BOT_PERSONAS[existingBots % BOT_PERSONAS.length];
    const botName = existingBots < BOT_PERSONAS.length ? persona.name : `Bot ${existingBots + 1}`;
    const bot: Player = {
      id: `bot_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      name: botName.charAt(0).toUpperCase() + botName.slice(1),
      avatar: persona.avatar,
      isBot: true,
      isHost: false,
      connected: true,
      hand: [],
      saidUno: false,
      eliminated: false,
      finishedPlace: null,
      wins: 0,
    };
    room.state.players.push(bot);
    return { ok: true, room };
  }

  removePlayerOrBot(socketId: string, targetId: string): { ok: true; room: Room } | { ok: false; error: string } {
    const found = this.getRoomBySocket(socketId);
    if (!found) return { ok: false, error: 'Not in a room.' };
    const { room, playerId } = found;
    const host = room.state.players.find((p) => p.id === playerId);
    if (!host?.isHost) return { ok: false, error: 'Only the host can remove players.' };
    if (room.state.phase !== 'lobby') return { ok: false, error: 'Cannot remove players mid-game.' };
    if (targetId === playerId) return { ok: false, error: 'Host cannot remove themselves.' };

    room.state.players = room.state.players.filter((p) => p.id !== targetId);
    const targetSocket = room.playerToSocket.get(targetId);
    if (targetSocket) {
      room.playerToSocket.delete(targetId);
      room.socketToPlayer.delete(targetSocket);
    }
    return { ok: true, room };
  }

  private clearMatchmakingTimer(room: Room): void {
    if (room.matchmakingTimer) {
      clearTimeout(room.matchmakingTimer);
      room.matchmakingTimer = null;
    }
  }

  private startMatchInternal(room: Room): void {
    this.clearBotTimer(room);
    this.clearMatchmakingTimer(room);
    room.matchmakingEndsAt = null;
    room.state = startGame(room.state.players, room.settings);
    this.scheduleBotIfNeeded(room, 4300);
  }

  startMatch(socketId: string): { ok: true; room: Room } | { ok: false; error: string } {
    const found = this.getRoomBySocket(socketId);
    if (!found) return { ok: false, error: 'Not in a room.' };
    const { room, playerId } = found;
    const host = room.state.players.find((p) => p.id === playerId);
    if (!host?.isHost) return { ok: false, error: 'Only the host can start the game.' };
    if (room.state.players.length < 2) {
      return { ok: false, error: 'Invite a friend or add at least 1 Bot to start (min 2 players).' };
    }

    this.startMatchInternal(room);
    return { ok: true, room };
  }

  returnToLobby(socketId: string): { ok: true; room: Room } | { ok: false; error: string } {
    const found = this.getRoomBySocket(socketId);
    if (!found) return { ok: false, error: 'Not in a room.' };
    const { room, playerId } = found;
    const host = room.state.players.find((p) => p.id === playerId);
    if (!host?.isHost) return { ok: false, error: 'Only the host can return to the lobby.' };

    this.clearBotTimer(room);
    this.clearMatchmakingTimer(room);
    room.matchmakingEndsAt = null;
    room.state.phase = 'lobby';
    room.state.winnerId = null;
    room.state.winReason = null;
    room.state.rankings = [];
    room.state.stateVersion = 0;
    room.state.pendingAction = null;
    room.state.pendingDraw = 0;
    room.state.pendingDrawMin = 0;
    room.state.players = room.state.players.map((p) => ({
      ...p,
      hand: [],
      saidUno: false,
      eliminated: false,
      finishedPlace: null,
    }));
    return { ok: true, room };
  }

  playCard(socketId: string, cardId: string, chosenColor?: CardColor): { ok: boolean; error?: string; room?: Room } {
    const found = this.getRoomBySocket(socketId);
    if (!found) return { ok: false, error: 'Not in a room.' };
    const { room, playerId } = found;
    const res = playCardAction(room.state, room.settings, playerId, cardId, chosenColor, false);
    if (!res.ok) return res;
    this.scheduleBotIfNeeded(room);
    return { ok: true, room };
  }

  drawCard(socketId: string): { ok: boolean; error?: string; room?: Room } {
    const found = this.getRoomBySocket(socketId);
    if (!found) return { ok: false, error: 'Not in a room.' };
    const { room, playerId } = found;
    const res = drawCardAction(room.state, room.settings, playerId, false);
    if (!res.ok) return res;
    this.scheduleBotIfNeeded(room);
    return { ok: true, room };
  }

  keepDrawnCard(socketId: string): { ok: boolean; error?: string; room?: Room } {
    const found = this.getRoomBySocket(socketId);
    if (!found) return { ok: false, error: 'Not in a room.' };
    const { room, playerId } = found;
    const res = keepDrawnCardAction(room.state, playerId);
    if (!res.ok) return res;
    this.scheduleBotIfNeeded(room);
    return { ok: true, room };
  }

  acknowledgeDrawnCards(socketId: string): { ok: boolean; error?: string; room?: Room } {
    const found = this.getRoomBySocket(socketId);
    if (!found) return { ok: false, error: 'Not in a room.' };
    const { room, playerId } = found;
    const res = acknowledgeDrawnAction(room.state, playerId);
    if (!res.ok) return res;
    this.scheduleBotIfNeeded(room);
    return { ok: true, room };
  }

  chooseSwapTarget(socketId: string, targetId: string): { ok: boolean; error?: string; room?: Room } {
    const found = this.getRoomBySocket(socketId);
    if (!found) return { ok: false, error: 'Not in a room.' };
    const { room, playerId } = found;
    const res = chooseSwapTargetAction(room.state, playerId, targetId);
    if (!res.ok) return res;
    this.scheduleBotIfNeeded(room);
    return { ok: true, room };
  }

  resolveColorRoulette(socketId: string, chosenColor: CardColor): { ok: boolean; error?: string; room?: Room } {
    const found = this.getRoomBySocket(socketId);
    if (!found) return { ok: false, error: 'Not in a room.' };
    const { room, playerId } = found;
    const res = resolveColorRouletteAction(room.state, room.settings, playerId, chosenColor, false);
    if (!res.ok) return res;
    this.scheduleBotIfNeeded(room);
    return { ok: true, room };
  }

  callUno(socketId: string): { ok: boolean; error?: string; room?: Room } {
    const found = this.getRoomBySocket(socketId);
    if (!found) return { ok: false, error: 'Not in a room.' };
    const { room, playerId } = found;
    const res = callUnoAction(room.state, playerId, room.settings);
    if (!res.ok) return res;
    return { ok: true, room };
  }

  catchUno(socketId: string, targetId: string): { ok: boolean; error?: string; room?: Room } {
    const found = this.getRoomBySocket(socketId);
    if (!found) return { ok: false, error: 'Not in a room.' };
    const { room, playerId } = found;
    const res = catchUnoAction(room.state, room.settings, playerId, targetId);
    if (!res.ok) return res;
    return { ok: true, room };
  }

  sendReaction(socketId: string, emoji: string, text: string): void {
    const found = this.getRoomBySocket(socketId);
    if (!found) return;
    const { room, playerId } = found;
    const player = room.state.players.find((p) => p.id === playerId);
    if (!player) return;
    this.onReaction(room, {
      id: `rx_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      playerId,
      playerName: player.name,
      emoji,
      text,
    });
  }

  sendChat(socketId: string, rawText: string): { ok: boolean; error?: string } {
    const found = this.getRoomBySocket(socketId);
    if (!found) return { ok: false, error: 'Not in a room.' };
    const { room, playerId } = found;
    const player = room.state.players.find((p) => p.id === playerId);
    if (!player) return { ok: false, error: 'Player not found.' };

    const text = String(rawText ?? '').replace(/\s+/g, ' ').trim().slice(0, 160);
    if (!text) return { ok: false, error: 'Empty message.' };

    const now = Date.now();
    const prevAt = room.lastChatAt.get(playerId) ?? 0;
    if (now - prevAt < 250) {
      return { ok: false, error: 'Slow down a moment before sending another message.' };
    }
    room.lastChatAt.set(playerId, now);

    const msg: ChatMessage = {
      id: `msg_${now.toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      playerId: player.id,
      playerName: player.name,
      avatar: player.avatar,
      text,
      timestamp: now,
    };
    room.chatMessages.push(msg);
    if (room.chatMessages.length > 40) {
      room.chatMessages = room.chatMessages.slice(-40);
    }
    this.onChatMessage(room, msg);
    return { ok: true };
  }

  leaveRoom(socketId: string, permanent = false): void {
    const found = this.getRoomBySocket(socketId);
    if (!found) return;
    const { room, playerId } = found;
    room.socketToPlayer.delete(socketId);

    const player = room.state.players.find((p) => p.id === playerId);
    if (!player) return;

    if (room.state.phase === 'lobby' || permanent) {
      room.playerToSocket.delete(playerId);
      const wasHost = player.isHost;
      room.state.players = room.state.players.filter((p) => p.id !== playerId);

      const remainingHumans = room.state.players.filter((p) => !p.isBot);
      if (remainingHumans.length === 0) {
        this.clearBotTimer(room);
        this.clearMatchmakingTimer(room);
        this.rooms.delete(room.code);
        return;
      }
      if (wasHost) {
        remainingHumans[0].isHost = true;
      }
      if (room.roomType === 'random' && room.state.phase === 'lobby') {
        this.pushSystemChat(room, `${player.name} left the matchmaking queue.`);
      }
    } else {
      player.connected = false;
    }

    this.onRoomUpdate(room);
  }

  getClientViewForPlayer(room: Room, playerId: string): ClientGameView {
    const view = buildClientView(room.code, room.settings, room.state, playerId);
    view.roomType = room.roomType;
    view.matchmakingEndsAt = room.matchmakingEndsAt;
    view.chatMessages = room.chatMessages;
    return view;
  }

  private clearBotTimer(room: Room): void {
    if (room.botTimer) {
      clearTimeout(room.botTimer);
      room.botTimer = null;
    }
  }

  private scheduleBotIfNeeded(room: Room, extraInitialMs = 0): void {
    this.clearBotTimer(room);
    if (room.state.phase !== 'playing') return;

    let botActing = false;
    const pending = room.state.pendingAction;
    if (pending?.type === 'choose_swap_target') {
      const p = room.state.players.find((x) => x.id === pending.playerId);
      botActing = Boolean(p?.isBot && !p.eliminated && p.finishedPlace === null);
    } else if (pending?.type === 'color_roulette') {
      const p = room.state.players.find((x) => x.id === pending.targetPlayerId);
      botActing = Boolean(p?.isBot && !p.eliminated && p.finishedPlace === null);
    } else if (pending?.type === 'drawn_card_decision') {
      const p = room.state.players.find((x) => x.id === pending.playerId);
      botActing = Boolean(p?.isBot && !p.eliminated && p.finishedPlace === null);
    } else if (pending?.type === 'acknowledge_drawn_cards') {
      // Wait for the human player to dismiss/tap their drawn card preview
      botActing = false;
    } else {
      const curr = room.state.players[room.state.currentTurnIndex];
      botActing = Boolean(curr?.isBot && !curr.eliminated && curr.finishedPlace === null);
    }

    if (!botActing) return;

    // Wait longer for voice announcements and multi-card flip-and-fly draw animations
    const cue = room.state.lastCue;
    let extraSpeechMs = 0;
    if (cue) {
      if (cue.chosenColor) {
        extraSpeechMs += 1850;
      } else if (cue.card?.color === 'wild' || (cue.count ?? 0) >= 2) {
        extraSpeechMs += 1350;
      }
      if ((cue.drawnCards?.length ?? 0) > 0) {
        extraSpeechMs += 950 + Math.min(4, cue.drawnCards!.length - 1) * 450;
      }
      if (cue.actorLastCard || cue.type === 'uno' || cue.type === 'knockout') {
        extraSpeechMs += 1550;
      }
    }

    const delay = 2000 + extraSpeechMs + extraInitialMs + Math.floor(Math.random() * 450);
    room.botTimer = setTimeout(() => {
      room.botTimer = null;
      const acted = executeBotTurnStep(room.state, room.settings);
      if (acted) {
        this.onRoomUpdate(room);
        this.scheduleBotIfNeeded(room);
      }
    }, delay);
  }
}
