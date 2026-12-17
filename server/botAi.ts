import {
  CARD_COLORS,
  callUnoAction,
  canPlayCard,
  catchUnoAction,
  chooseSwapTargetAction,
  drawCardAction,
  getActivePlayers,
  getDrawValue,
  needsCasterColorChoice,
  playCardAction,
  resolveColorRouletteAction,
} from '../shared/unoEngine';
import { BotDifficulty, CardColor, GameState, Player, RoomSettings, UnoCard } from '../shared/types';

function pickDominantColor(hand: UnoCard[], excludeCardId?: string, difficulty: BotDifficulty = 'medium'): CardColor {
  if (difficulty === 'easy' && Math.random() < 0.5) {
    return CARD_COLORS[Math.floor(Math.random() * 4)];
  }
  const counts: Record<CardColor, number> = { red: 0, yellow: 0, green: 0, blue: 0 };
  for (const c of hand) {
    if (c.id === excludeCardId) continue;
    if (c.color !== 'wild') {
      counts[c.color] += 1;
    }
  }
  let bestCount = -1;
  let tied: CardColor[] = [];
  for (const color of CARD_COLORS) {
    if (counts[color] > bestCount) {
      bestCount = counts[color];
      tied = [color];
    } else if (counts[color] === bestCount) {
      tied.push(color);
    }
  }
  return tied[Math.floor(Math.random() * tied.length)] ?? CARD_COLORS[Math.floor(Math.random() * 4)];
}

function scoreCardForBot(
  card: UnoCard,
  bot: Player,
  state: GameState,
  settings: RoomSettings,
): number {
  const difficulty: BotDifficulty = settings.botDifficulty ?? 'medium';
  if (difficulty === 'easy') {
    if (card.value === 'wild_reverse_draw4' && getActivePlayers(state).length === 2 && state.pendingDraw === 0) {
      return Math.random() * 10 - 5;
    }
    return 10 + Math.random() * 25;
  }

  const active = getActivePlayers(state);
  const opponents = active.filter((p) => p.id !== bot.id);
  const minOppCards = opponents.length > 0 ? Math.min(...opponents.map((o) => o.hand.length)) : 7;
  const avgOppCards = opponents.reduce((s, o) => s + o.hand.length, 0) / Math.max(1, opponents.length);
  const isHard = difficulty === 'hard';

  // Avoid bouncing Wild Reverse +4 onto yourself in 2-player when not stacking
  if (card.value === 'wild_reverse_draw4' && active.length === 2 && state.pendingDraw === 0) {
    return -150;
  }

  let score = 15 + (isHard ? Math.random() * 2 : Math.random() * 10 - 5);

  // Shedding cards when bot is close to winning
  if (bot.hand.length <= 3 && card.color !== 'wild') {
    score += isHard ? 26 : 18;
  }

  if (card.value === 'discard_all' && card.color !== 'wild') {
    const sameColorCount = bot.hand.filter((c) => c.color === card.color).length;
    score += sameColorCount * (isHard ? 32 : 24);
  }

  if (card.value === 'skip_everyone') {
    score += isHard ? 44 : 34;
  }

  if (card.value === 'skip' || (card.value === 'reverse' && active.length === 2)) {
    score += minOppCards <= 3 ? (isHard ? 52 : 38) : 20;
  }

  const drawVal = getDrawValue(card.value);
  if (drawVal > 0) {
    if (state.pendingDraw > 0) {
      // Save bigger stackers (+6/+10) if a smaller valid stacker (+2/+4) works
      score += (isHard ? 80 : 65) - drawVal * 1.5;
    } else if (minOppCards <= 2) {
      score += (isHard ? 58 : 38) + drawVal * 2;
    } else if (isHard && bot.hand.length > 3) {
      // Hard bots save big wild draw cards when nobody is threatened
      score += drawVal >= 6 ? 4 : 16 + drawVal;
    } else {
      score += minOppCards <= 3 ? 34 + drawVal * 1.5 : 14 + drawVal;
    }
  }

  if (card.value === 'wild_color_roulette') {
    score += minOppCards <= 4 ? (isHard ? 46 : 32) : 18;
  }

  if (settings.sevenZeroRule && card.value === '7') {
    if (bot.hand.length === 1) {
      score += 120; // last card wins immediately without swapping!
    } else if (bot.hand.length > minOppCards) {
      score += (isHard ? 56 : 42) + (bot.hand.length - minOppCards) * 5;
    } else {
      score -= isHard ? 65 : 35;
    }
  }

  if (settings.sevenZeroRule && card.value === '0') {
    if (bot.hand.length === 1) {
      score += 120;
    } else if (bot.hand.length > avgOppCards) {
      score += isHard ? 42 : 30;
    } else {
      score -= isHard ? 55 : 32;
    }
  }

  // Prefer playing colors bot has many of so it controls the suit
  if (card.color !== 'wild') {
    const sameColor = bot.hand.filter((c) => c.color === card.color).length;
    score += sameColor * (isHard ? 5 : 3);
  } else {
    // Save plain Wilds until needed, unless low on cards
    score -= bot.hand.length <= 2 ? 0 : isHard ? 16 : 8;
  }

  return score;
}

export function executeBotTurnStep(state: GameState, settings: RoomSettings): boolean {
  if (state.phase !== 'playing') return false;
  const difficulty: BotDifficulty = settings.botDifficulty ?? 'medium';
  const unoChance = difficulty === 'easy' ? 0.45 : difficulty === 'hard' ? 0.96 : 0.78;

  const pending = state.pendingAction;
  if (pending?.type === 'choose_swap_target') {
    const bot = state.players.find(
      (p) => p.id === pending.playerId && p.isBot && !p.eliminated && p.finishedPlace === null,
    );
    if (!bot) return false;
    const candidates = getActivePlayers(state).filter((p) => p.id !== bot.id);
    if (candidates.length === 0) return false;
    if (difficulty === 'easy') {
      const pick = candidates[Math.floor(Math.random() * candidates.length)];
      return chooseSwapTargetAction(state, bot.id, pick.id).ok;
    }
    candidates.sort((a, b) => a.hand.length - b.hand.length);
    return chooseSwapTargetAction(state, bot.id, candidates[0].id).ok;
  }

  if (pending?.type === 'color_roulette') {
    const bot = state.players.find(
      (p) => p.id === pending.targetPlayerId && p.isBot && !p.eliminated && p.finishedPlace === null,
    );
    if (!bot) return false;
    if (difficulty === 'easy') {
      const pick = CARD_COLORS[Math.floor(Math.random() * 4)];
      return resolveColorRouletteAction(state, settings, bot.id, pick).ok;
    }
    const counts: Record<CardColor, number> = { red: 0, yellow: 0, green: 0, blue: 0 };
    for (const c of bot.hand) {
      if (c.color !== 'wild') counts[c.color] += 1;
    }
    // Hard bots also notice colors they don't hold vs balanced; least-held minimizes damage if hoping to hit fast? Wait: picking MOST-held isn't best in roulette, picking random/least is unpredictable
    const sorted = [...CARD_COLORS].sort((a, b) => counts[a] - counts[b]);
    return resolveColorRouletteAction(state, settings, bot.id, sorted[0]).ok;
  }

  if (pending?.type === 'drawn_card_decision') {
    const bot = state.players.find(
      (p) => p.id === pending.playerId && p.isBot && !p.eliminated && p.finishedPlace === null,
    );
    if (!bot) return false;
    const card = bot.hand.find((c) => c.id === pending.cardId);
    if (!card) return false;
    if (bot.hand.length === 2 && Math.random() < unoChance) {
      callUnoAction(state, bot.id, settings);
    }
    const chosen = needsCasterColorChoice(card)
      ? pickDominantColor(bot.hand, card.id, difficulty)
      : undefined;
    return playCardAction(state, settings, bot.id, card.id, chosen, false).ok;
  }

  const current = state.players[state.currentTurnIndex];
  if (!current || !current.isBot || current.eliminated || current.finishedPlace !== null) return false;

  // Hard bots occasionally catch opponents who forgot to call UNO before taking their turn
  if (difficulty === 'hard' && Math.random() < 0.65) {
    const unguarded = getActivePlayers(state).find(
      (p) => p.id !== current.id && p.hand.length === 1 && !p.saidUno,
    );
    if (unguarded) {
      catchUnoAction(state, settings, current.id, unguarded.id);
    }
  }

  const playable = current.hand.filter((c) => canPlayCard(state, settings, current.id, c));
  if (playable.length === 0) {
    return drawCardAction(state, settings, current.id, true).ok;
  }

  playable.sort(
    (a, b) => scoreCardForBot(b, current, state, settings) - scoreCardForBot(a, current, state, settings),
  );
  const chosenCard = playable[0];

  // If only playable card in 2P is Wild Reverse +4 with no pending draw, draw instead of self-hitting (on Medium/Hard)
  if (
    difficulty !== 'easy' &&
    chosenCard.value === 'wild_reverse_draw4' &&
    getActivePlayers(state).length === 2 &&
    state.pendingDraw === 0 &&
    playable.length === 1
  ) {
    return drawCardAction(state, settings, current.id, true).ok;
  }

  if (current.hand.length === 2 && Math.random() < unoChance) {
    callUnoAction(state, current.id, settings);
  }

  const chosenColor = needsCasterColorChoice(chosenCard)
    ? pickDominantColor(current.hand, chosenCard.id, difficulty)
    : undefined;

  return playCardAction(state, settings, current.id, chosenCard.id, chosenColor, false).ok;
}
