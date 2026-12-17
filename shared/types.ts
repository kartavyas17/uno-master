export type CardColor = 'red' | 'yellow' | 'green' | 'blue';
export type CardSuitColor = CardColor | 'wild';

export type CardValue =
  | '0'
  | '1'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | 'skip'
  | 'reverse'
  | 'draw2'
  | 'draw4'
  | 'skip_everyone'
  | 'discard_all'
  | 'wild'
  | 'wild_draw4'
  | 'wild_reverse_draw4'
  | 'wild_draw6'
  | 'wild_draw10'
  | 'wild_color_roulette';

export interface UnoCard {
  id: string;
  color: CardSuitColor;
  value: CardValue;
}

export type GameMode = 'classic' | 'no_mercy';
export type BotDifficulty = 'easy' | 'medium' | 'hard';

export interface RoomSettings {
  mode: GameMode;
  startingCards: number; // 3 - 15
  maxPlayers: number; // 2 - 10
  drawUntilPlayable: boolean;
  stackingEnabled: boolean;
  sevenZeroRule: boolean;
  mercyLimit: number; // 25 in No Mercy, 0 in Classic
  botDifficulty: BotDifficulty;
}

export interface Player {
  id: string;
  name: string;
  avatar: string;
  isBot: boolean;
  isHost: boolean;
  connected: boolean;
  hand: UnoCard[];
  saidUno: boolean;
  eliminated: boolean;
  finishedPlace: number | null;
  wins: number;
}

export interface PublicPlayer {
  id: string;
  name: string;
  avatar: string;
  isBot: boolean;
  isHost: boolean;
  connected: boolean;
  cardCount: number;
  saidUno: boolean;
  eliminated: boolean;
  finishedPlace: number | null;
  wins: number;
}

export interface PlayerRanking {
  playerId: string;
  place: number;
  reason: string;
}

export interface ChatMessage {
  id: string;
  playerId: string;
  playerName: string;
  avatar: string;
  text: string;
  timestamp: number;
  isSystem?: boolean;
}

export type PendingAction =
  | { type: 'choose_swap_target'; playerId: string }
  | { type: 'color_roulette'; targetPlayerId: string; playedById: string }
  | { type: 'drawn_card_decision'; playerId: string; cardId: string }
  | { type: 'acknowledge_drawn_cards'; playerId: string }
  | null;

export interface GameEventLog {
  id: string;
  timestamp: number;
  text: string;
  tone: 'info' | 'action' | 'danger' | 'uno' | 'love' | 'win';
}

export interface GameAnimationCue {
  id: string;
  type:
    | 'play'
    | 'draw'
    | 'uno'
    | 'penalty'
    | 'knockout'
    | 'swap'
    | 'pass_all'
    | 'roulette'
    | 'skip_everyone'
    | 'discard_all'
    | 'reverse'
    | 'win';
  actorId?: string;
  targetId?: string;
  card?: UnoCard;
  count?: number;
  chosenColor?: CardColor;
  label?: string;
  actorLastCard?: boolean;
  drawnCards?: UnoCard[];
  finishedPlayerId?: string;
  finishedPlace?: number;
}

export interface GameState {
  phase: 'lobby' | 'playing' | 'finished';
  players: Player[];
  drawPile: UnoCard[];
  discardPile: UnoCard[];
  activeColor: CardColor;
  direction: 1 | -1;
  currentTurnIndex: number;
  pendingDraw: number;
  pendingDrawMin: number;
  pendingAction: PendingAction;
  winnerId: string | null;
  winReason: string | null;
  rankings: PlayerRanking[];
  turnNumber: number;
  stateVersion: number;
  logs: GameEventLog[];
  lastCue: GameAnimationCue | null;
}

export interface ClientGameView {
  roomCode: string;
  roomType: 'private' | 'random' | 'single';
  matchmakingEndsAt: number | null;
  settings: RoomSettings;
  phase: 'lobby' | 'playing' | 'finished';
  myId: string;
  myHand: UnoCard[];
  players: PublicPlayer[];
  drawPileCount: number;
  topDiscard: UnoCard | null;
  recentDiscards: UnoCard[];
  activeColor: CardColor;
  direction: 1 | -1;
  currentPlayerId: string | null;
  pendingDraw: number;
  pendingDrawMin: number;
  pendingAction: PendingAction;
  winnerId: string | null;
  winReason: string | null;
  rankings: PlayerRanking[];
  turnNumber: number;
  stateVersion: number;
  serverTime: number;
  logs: GameEventLog[];
  chatMessages: ChatMessage[];
  lastCue: GameAnimationCue | null;
  playableCardIds: string[];
  canCatchUnoIds: string[];
}

export interface ReactionPayload {
  id: string;
  playerId: string;
  playerName: string;
  emoji: string;
  text: string;
}
