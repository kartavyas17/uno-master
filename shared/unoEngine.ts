import {
  CardColor,
  CardValue,
  ClientGameView,
  GameAnimationCue,
  GameEventLog,
  GameMode,
  GameState,
  Player,
  RoomSettings,
  UnoCard,
} from './types';

export const CARD_COLORS: CardColor[] = ['red', 'yellow', 'green', 'blue'];

let idCounter = 0;
function uid(prefix = 'id'): string {
  idCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${idCounter.toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function defaultSettingsForMode(mode: GameMode): RoomSettings {
  if (mode === 'no_mercy') {
    return {
      mode: 'no_mercy',
      startingCards: 7,
      maxPlayers: 10,
      drawUntilPlayable: true,
      stackingEnabled: true,
      sevenZeroRule: true,
      mercyLimit: 25,
      botDifficulty: 'medium',
    };
  }
  return {
    mode: 'classic',
    startingCards: 7,
    maxPlayers: 10,
    drawUntilPlayable: false,
    stackingEnabled: false,
    sevenZeroRule: false,
    mercyLimit: 0,
    botDifficulty: 'medium',
  };
}

function randomIndex(maxExclusive: number): number {
  if (maxExclusive <= 1) return 0;
  if (typeof globalThis.crypto?.getRandomValues === 'function') {
    const buf = new Uint32Array(1);
    globalThis.crypto.getRandomValues(buf);
    return buf[0] % maxExclusive;
  }
  return Math.floor(Math.random() * maxExclusive);
}

export function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let pass = 0; pass < 2; pass += 1) {
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = randomIndex(i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
  }
  return copy;
}

export function buildSingleDeck(mode: GameMode): UnoCard[] {
  const cards: UnoCard[] = [];

  if (mode === 'classic') {
    for (const color of CARD_COLORS) {
      cards.push({ id: uid('c'), color, value: '0' });
      const nums: CardValue[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
      for (const value of nums) {
        cards.push({ id: uid('c'), color, value });
        cards.push({ id: uid('c'), color, value });
      }
      const actions: CardValue[] = ['skip', 'reverse', 'draw2'];
      for (const value of actions) {
        cards.push({ id: uid('c'), color, value });
        cards.push({ id: uid('c'), color, value });
      }
    }
    for (let i = 0; i < 4; i += 1) {
      cards.push({ id: uid('c'), color: 'wild', value: 'wild' });
      cards.push({ id: uid('c'), color: 'wild', value: 'wild_draw4' });
    }
    return cards;
  }

  // UNO No Mercy deck
  for (const color of CARD_COLORS) {
    const nums: CardValue[] = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
    for (const value of nums) {
      cards.push({ id: uid('c'), color, value });
      cards.push({ id: uid('c'), color, value });
    }
    const actions: CardValue[] = ['skip', 'reverse', 'draw2', 'draw4', 'skip_everyone'];
    for (const value of actions) {
      cards.push({ id: uid('c'), color, value });
      cards.push({ id: uid('c'), color, value });
    }
    for (let i = 0; i < 3; i += 1) {
      cards.push({ id: uid('c'), color, value: 'discard_all' });
    }
  }

  for (let i = 0; i < 8; i += 1) {
    cards.push({ id: uid('c'), color: 'wild', value: 'wild_reverse_draw4' });
  }
  for (let i = 0; i < 4; i += 1) {
    cards.push({ id: uid('c'), color: 'wild', value: 'wild_draw6' });
    cards.push({ id: uid('c'), color: 'wild', value: 'wild_draw10' });
    cards.push({ id: uid('c'), color: 'wild', value: 'wild_color_roulette' });
    cards.push({ id: uid('c'), color: 'wild', value: 'wild' });
  }

  return cards;
}

export function createGameDeck(mode: GameMode, playerCount: number, startingCards: number): UnoCard[] {
  const neededForDeal = playerCount * startingCards + 28;
  const singleDeck = buildSingleDeck(mode);
  let fullDeck = [...singleDeck];
  while (fullDeck.length < neededForDeal) {
    fullDeck = [...fullDeck, ...buildSingleDeck(mode)];
  }
  return shuffle(fullDeck);
}

export function getDrawValue(value: CardValue): number {
  switch (value) {
    case 'draw2':
      return 2;
    case 'draw4':
    case 'wild_draw4':
    case 'wild_reverse_draw4':
      return 4;
    case 'wild_draw6':
      return 6;
    case 'wild_draw10':
      return 10;
    default:
      return 0;
  }
}

export function needsCasterColorChoice(card: UnoCard): boolean {
  return (
    card.value === 'wild' ||
    card.value === 'wild_draw4' ||
    card.value === 'wild_reverse_draw4' ||
    card.value === 'wild_draw6' ||
    card.value === 'wild_draw10'
  );
}

export function isNumberCard(value: CardValue): boolean {
  return ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'].includes(value);
}

export function formatCardName(card: UnoCard): string {
  const colorLabel = card.color === 'wild' ? '' : `${card.color.toUpperCase()} `;
  switch (card.value) {
    case 'skip':
      return `${colorLabel}Skip`;
    case 'reverse':
      return `${colorLabel}Reverse`;
    case 'draw2':
      return `${colorLabel}+2`;
    case 'draw4':
      return `${colorLabel}+4`;
    case 'skip_everyone':
      return `${colorLabel}Skip Everyone`;
    case 'discard_all':
      return `${colorLabel}Discard All`;
    case 'wild':
      return 'Wild';
    case 'wild_draw4':
      return 'Wild +4';
    case 'wild_reverse_draw4':
      return 'Wild Reverse +4';
    case 'wild_draw6':
      return 'Wild +6';
    case 'wild_draw10':
      return 'Wild +10';
    case 'wild_color_roulette':
      return 'Color Roulette';
    default:
      return `${colorLabel}${card.value}`;
  }
}

function addLog(state: GameState, text: string, tone: GameEventLog['tone'] = 'info'): void {
  state.logs.push({
    id: uid('log'),
    timestamp: Date.now(),
    text,
    tone,
  });
  if (state.logs.length > 28) {
    state.logs = state.logs.slice(-28);
  }
}

function setCue(state: GameState, cue: Omit<GameAnimationCue, 'id'>): void {
  state.lastCue = { id: uid('cue'), ...cue };
}

function bumpVersion(state: GameState): void {
  state.stateVersion = (state.stateVersion ?? 0) + 1;
}

export function getActivePlayers(state: GameState): Player[] {
  return state.players.filter((p) => !p.eliminated && p.finishedPlace === null);
}

export function getNextActiveIndex(state: GameState, fromIndex: number, steps = 1): number {
  const total = state.players.length;
  if (total === 0) return 0;
  let idx = fromIndex;
  let remaining = steps;
  let safety = 0;
  while (remaining > 0 && safety < total * 4) {
    idx = (idx + state.direction + total) % total;
    if (!state.players[idx].eliminated && state.players[idx].finishedPlace === null) {
      remaining -= 1;
    }
    safety += 1;
  }
  return idx;
}

function ensureDrawPile(state: GameState, settings: RoomSettings): void {
  if (state.drawPile.length > 0) return;

  if (state.discardPile.length > 1) {
    const top = state.discardPile[state.discardPile.length - 1];
    const recycled = state.discardPile.slice(0, -1);
    state.discardPile = [top];
    state.drawPile = shuffle(recycled);
    addLog(state, 'Discard pile reshuffled into the draw pile.', 'info');
    return;
  }

  // Fallback if all cards are in players' hands (e.g., 10 players with huge hands)
  state.drawPile = shuffle(buildSingleDeck(settings.mode));
  addLog(state, 'Fresh reserve deck added to the draw pile!', 'info');
}

function drawOneCard(state: GameState, settings: RoomSettings): UnoCard {
  ensureDrawPile(state, settings);
  return state.drawPile.pop()!;
}

export function startGame(playersInput: Player[], settings: RoomSettings): GameState {
  const players: Player[] = playersInput.map((p) => ({
    ...p,
    hand: [],
    saidUno: false,
    eliminated: false,
    finishedPlace: null,
  }));

  const deck = createGameDeck(settings.mode, players.length, settings.startingCards);

  // Pick a clean starting number card BEFORE dealing so the match ALWAYS opens with a 0-9 number card
  const numberCandidates: number[] = [];
  for (let i = 0; i < deck.length; i += 1) {
    if (deck[i].color !== 'wild' && isNumberCard(deck[i].value)) {
      numberCandidates.push(i);
    }
  }
  const firstCardIndex =
    numberCandidates.length > 0
      ? numberCandidates[randomIndex(numberCandidates.length)]
      : 0;
  const [firstCard] = deck.splice(firstCardIndex, 1);
  const activeColor: CardColor = firstCard.color === 'wild' ? 'red' : firstCard.color;

  for (let c = 0; c < settings.startingCards; c += 1) {
    for (const player of players) {
      const card = deck.pop()!;
      player.hand.push(card);
    }
  }

  // Pick a random starting player fairly every match!
  const startingTurnIndex = randomIndex(players.length);

  const state: GameState = {
    phase: 'playing',
    players,
    drawPile: deck,
    discardPile: [firstCard],
    activeColor,
    direction: 1,
    currentTurnIndex: startingTurnIndex,
    pendingDraw: 0,
    pendingDrawMin: 0,
    pendingAction: null,
    winnerId: null,
    winReason: null,
    rankings: [],
    turnNumber: 1,
    stateVersion: 1,
    logs: [],
    lastCue: null,
  };

  addLog(
    state,
    `${settings.mode === 'no_mercy' ? 'UNO No Mercy' : 'Classic UNO'} started with ${settings.startingCards} cards each!`,
    'love',
  );
  addLog(
    state,
    `Opening card: ${formatCardName(firstCard)}. ${players[startingTurnIndex].name} goes first!`,
    'info',
  );

  return state;
}

export function canPlayCard(
  state: GameState,
  settings: RoomSettings,
  playerId: string,
  card: UnoCard,
): boolean {
  if (state.phase !== 'playing') return false;
  const currentPlayer = state.players[state.currentTurnIndex];
  if (
    !currentPlayer ||
    currentPlayer.id !== playerId ||
    currentPlayer.eliminated ||
    currentPlayer.finishedPlace !== null
  ) {
    return false;
  }

  if (state.pendingAction) {
    if (state.pendingAction.type === 'drawn_card_decision' && state.pendingAction.playerId === playerId) {
      return card.id === state.pendingAction.cardId;
    }
    return false;
  }

  if (state.pendingDraw > 0) {
    if (!settings.stackingEnabled) return false;
    const drawVal = getDrawValue(card.value);
    return drawVal > 0 && drawVal >= state.pendingDrawMin;
  }

  if (card.color === 'wild') return true;
  if (card.color === state.activeColor) return true;
  const top = state.discardPile[state.discardPile.length - 1];
  if (top && card.value === top.value) return true;

  return false;
}

function checkMercyEliminations(state: GameState, settings: RoomSettings): boolean {
  if (settings.mercyLimit <= 0) return false;

  let anyEliminated = false;
  for (const player of state.players) {
    if (!player.eliminated && player.finishedPlace === null && player.hand.length >= settings.mercyLimit) {
      player.eliminated = true;
      player.saidUno = false;
      state.drawPile = shuffle([...state.drawPile, ...player.hand]);
      player.hand = [];
      anyEliminated = true;
      addLog(state, `MERCY KNOCKOUT! ${player.name} reached ${settings.mercyLimit}+ cards and is OUT!`, 'danger');
      setCue(state, {
        type: 'knockout',
        targetId: player.id,
        label: `${player.name} KNOCKED OUT!`,
      });
    }
  }

  const remaining = getActivePlayers(state);
  if (remaining.length === 1) {
    const survivor = remaining[0];
    const rankings = state.rankings ?? [];
    if (state.winnerId) {
      // Earlier winner already took 1st place; survivor claims the next podium spot
      const place = rankings.length + 1;
      survivor.finishedPlace = place;
      rankings.push({ playerId: survivor.id, place, reason: 'Last remaining opponent (Mercy KO)' });
      state.rankings = rankings;
      const firstWinner = state.players.find((p) => p.id === state.winnerId) ?? survivor;
      finishGame(state, firstWinner, state.winReason ?? 'Match Complete!', true);
    } else {
      finishGame(state, survivor, 'Last Player Standing (Mercy Rule!)');
    }
  } else if (remaining.length === 0 && state.players.length > 0) {
    const firstWinner = state.winnerId
      ? state.players.find((p) => p.id === state.winnerId) ?? state.players[0]
      : state.players[0];
    finishGame(state, firstWinner, 'Match Ended', Boolean(state.winnerId));
  }

  return anyEliminated;
}

function finishGame(
  state: GameState,
  winner: Player,
  reason: string,
  alreadyCountedWin = false,
): void {
  state.rankings = state.rankings ?? [];
  if (winner.finishedPlace === null && !winner.eliminated) {
    const place = state.rankings.length + 1;
    winner.finishedPlace = place;
    state.rankings.push({ playerId: winner.id, place, reason });
  }
  // Assign final podium spots to any remaining active player (e.g. 2nd place in a 2-player game)
  const leftover = getActivePlayers(state);
  for (const p of leftover) {
    const place = state.rankings.length + 1;
    p.finishedPlace = place;
    state.rankings.push({ playerId: p.id, place, reason: 'Finished match' });
  }

  state.phase = 'finished';
  state.winnerId = winner.id;
  state.winReason = reason;
  state.pendingAction = null;
  state.pendingDraw = 0;
  state.pendingDrawMin = 0;
  if (!alreadyCountedWin) {
    winner.wins += 1;
    addLog(state, `${winner.name} wins! (${reason})`, 'win');
  } else {
    addLog(state, `Match finished! ${winner.name} took 1st place.`, 'win');
  }
  setCue(state, {
    type: 'win',
    actorId: winner.id,
    label: `${winner.name} WINS!`,
  });
}

function checkHandWin(
  state: GameState,
  player: Player,
): { finishedMatch: boolean; finishedPlace: number | null } {
  if (player.hand.length > 0) {
    return { finishedMatch: false, finishedPlace: null };
  }

  state.rankings = state.rankings ?? [];
  const activeBefore = getActivePlayers(state);
  const place = state.rankings.length + 1;
  player.finishedPlace = place;
  player.saidUno = false;
  state.rankings.push({ playerId: player.id, place, reason: 'Emptied their hand!' });

  if (place === 1) {
    player.wins += 1;
    state.winnerId = player.id;
    state.winReason = 'Emptied their hand!';
  }

  // If 2 or more active players remain, keep playing!
  const remainingActive = activeBefore.filter((p) => p.id !== player.id);
  if (remainingActive.length >= 2) {
    addLog(
      state,
      `#${place} ${player.name} emptied their hand! ${remainingActive.length} players keep playing!`,
      'win',
    );
    return { finishedMatch: false, finishedPlace: place };
  }

  const champion = state.players.find((p) => p.id === state.winnerId) ?? player;
  finishGame(state, champion, state.winReason ?? 'Emptied their hand!', true);
  return { finishedMatch: true, finishedPlace: place };
}

function advanceTurn(state: GameState, steps = 1): void {
  if (state.phase !== 'playing') return;
  state.currentTurnIndex = getNextActiveIndex(state, state.currentTurnIndex, steps);
  state.turnNumber += 1;
}

export interface ActionResult {
  ok: boolean;
  error?: string;
}

function finishActionOk(state: GameState): ActionResult {
  bumpVersion(state);
  return { ok: true };
}

export function playCardAction(
  state: GameState,
  settings: RoomSettings,
  playerId: string,
  cardId: string,
  chosenColor?: CardColor,
  deferHumanDrawAck = false,
): ActionResult {
  if (state.phase !== 'playing') return { ok: false, error: 'Game is not active.' };
  const playerIndex = state.players.findIndex((p) => p.id === playerId);
  if (playerIndex !== state.currentTurnIndex) return { ok: false, error: 'Not your turn.' };
  const player = state.players[playerIndex];
  if (player.eliminated || player.finishedPlace !== null) {
    return { ok: false, error: 'You are no longer active in this round.' };
  }
  const cardIndex = player.hand.findIndex((c) => c.id === cardId);
  if (cardIndex === -1) return { ok: false, error: 'Card not in hand.' };

  const card = player.hand[cardIndex];
  if (!canPlayCard(state, settings, playerId, card)) {
    return { ok: false, error: 'That card cannot be played right now.' };
  }

  if (needsCasterColorChoice(card) && !chosenColor) {
    return { ok: false, error: 'Please select a color for this Wild card.' };
  }

  // Clear drawn-card decision if playing the drawn card
  if (state.pendingAction?.type === 'drawn_card_decision') {
    state.pendingAction = null;
  }

  // Remove card from hand
  const wasTwoCards = player.hand.length === 2;
  player.hand.splice(cardIndex, 1);

  // Handle Discard All: discard every other card in hand matching this color
  if (card.value === 'discard_all' && card.color !== 'wild') {
    const sameColorCards = player.hand.filter((c) => c.color === card.color);
    player.hand = player.hand.filter((c) => c.color !== card.color);
    for (const extra of sameColorCards) {
      state.discardPile.push(extra);
    }
    state.discardPile.push(card);
    state.activeColor = card.color;

    if (player.hand.length !== 1) {
      player.saidUno = false;
    } else if (!wasTwoCards) {
      // Dropped from >2 down to 1 via Discard All -> must say UNO
      player.saidUno = false;
    }

    addLog(
      state,
      `${player.name} played ${formatCardName(card)} and dumped ${sameColorCards.length + 1} ${card.color} cards!`,
      'action',
    );
    const winRes = checkHandWin(state, player);
    if (winRes.finishedMatch) return finishActionOk(state);

    setCue(state, {
      type: 'discard_all',
      actorId: player.id,
      card,
      count: sameColorCards.length + 1,
      label: winRes.finishedPlace
        ? `#${winRes.finishedPlace} ${player.name} FINISHED!`
        : `DISCARD ALL ${card.color.toUpperCase()}!`,
      actorLastCard: player.hand.length === 1 && player.saidUno,
      finishedPlayerId: winRes.finishedPlace ? player.id : undefined,
      finishedPlace: winRes.finishedPlace ?? undefined,
    });

    advanceTurn(state, 1);
    return finishActionOk(state);
  }

  // Standard placement onto discard pile
  state.discardPile.push(card);
  if (card.color !== 'wild') {
    state.activeColor = card.color;
  } else if (chosenColor) {
    state.activeColor = chosenColor;
  }

  // Maintain UNO armed flag if player dropped 2 -> 1 and had armed UNO
  if (player.hand.length !== 1) {
    player.saidUno = false;
  } else if (!wasTwoCards) {
    player.saidUno = false;
  }

  // Check if player emptied their hand (if 2+ active players remain, match continues!)
  const winRes = checkHandWin(state, player);
  if (winRes.finishedMatch) {
    return finishActionOk(state);
  }

  const finishedTag = winRes.finishedPlace ? ` (#${winRes.finishedPlace})` : '';
  const finMeta = winRes.finishedPlace
    ? { finishedPlayerId: player.id, finishedPlace: winRes.finishedPlace }
    : {};

  const activeCount = getActivePlayers(state).length;
  const drawVal = getDrawValue(card.value);

  // Handle draw cards (including stacking!)
  if (drawVal > 0) {
    if (card.value === 'wild_reverse_draw4') {
      state.direction = state.direction === 1 ? -1 : 1;
    }

    if (settings.stackingEnabled) {
      state.pendingDraw += drawVal;
      state.pendingDrawMin = drawVal;

      if (card.value === 'wild_reverse_draw4' && activeCount === 2 && player.finishedPlace === null) {
        addLog(
          state,
          `${player.name} played Wild Reverse +4 (${state.activeColor.toUpperCase()})! 2-player rule: reverses back to ${player.name} (+${state.pendingDraw})!`,
          'danger',
        );
      } else {
        addLog(
          state,
          `${player.name}${finishedTag} stacked ${formatCardName(card)}${chosenColor ? ` -> ${chosenColor.toUpperCase()}` : ''}! Stack is now +${state.pendingDraw}!`,
          'danger',
        );
      }

      setCue(state, {
        type: 'play',
        actorId: player.id,
        card,
        count: state.pendingDraw,
        chosenColor,
        label: winRes.finishedPlace
          ? `#${winRes.finishedPlace} ${player.name}! +${state.pendingDraw} STACK!`
          : `+${state.pendingDraw} STACK!`,
        actorLastCard: player.hand.length === 1 && player.saidUno,
        ...finMeta,
      });

      advanceTurn(state, 1);
      return finishActionOk(state);
    }

    // Classic UNO non-stacking draw card: next player draws immediately and loses turn
    const targetIdx = getNextActiveIndex(state, state.currentTurnIndex, 1);
    const target = state.players[targetIdx];
    const penaltyDrawn: UnoCard[] = [];
    for (let i = 0; i < drawVal; i += 1) {
      const c = drawOneCard(state, settings);
      target.hand.push(c);
      penaltyDrawn.push(c);
    }
    target.saidUno = false;

    addLog(
      state,
      `${player.name}${finishedTag} played ${formatCardName(card)}${chosenColor ? ` (${chosenColor.toUpperCase()})` : ''}! ${target.name} draws ${drawVal} and is skipped.`,
      'danger',
    );
    setCue(state, {
      type: 'penalty',
      actorId: player.id,
      targetId: target.id,
      card,
      count: drawVal,
      chosenColor,
      label: winRes.finishedPlace
        ? `#${winRes.finishedPlace} ${player.name}! ${target.name} +${drawVal}!`
        : `${target.name} +${drawVal}!`,
      actorLastCard: player.hand.length === 1 && player.saidUno,
      drawnCards: penaltyDrawn,
      ...finMeta,
    });

    checkMercyEliminations(state, settings);
    if (state.phase !== 'playing') return finishActionOk(state);

    if (deferHumanDrawAck && !target.isBot) {
      state.currentTurnIndex = targetIdx;
      state.pendingAction = { type: 'acknowledge_drawn_cards', playerId: target.id };
      return finishActionOk(state);
    }

    // Skip the penalized player
    state.currentTurnIndex = getNextActiveIndex(state, targetIdx, 1);
    state.turnNumber += 1;
    return finishActionOk(state);
  }

  // Handle Skip
  if (card.value === 'skip') {
    const skippedIdx = getNextActiveIndex(state, state.currentTurnIndex, 1);
    const skipped = state.players[skippedIdx];
    addLog(state, `${player.name}${finishedTag} skipped ${skipped.name}!`, 'action');
    setCue(state, {
      type: 'play',
      actorId: player.id,
      targetId: skipped.id,
      card,
      label: winRes.finishedPlace
        ? `#${winRes.finishedPlace} ${player.name}! ${skipped.name} SKIPPED!`
        : `${skipped.name} SKIPPED!`,
      actorLastCard: player.hand.length === 1 && player.saidUno,
      ...finMeta,
    });
    advanceTurn(state, 2);
    return finishActionOk(state);
  }

  // Handle Skip Everyone
  if (card.value === 'skip_everyone') {
    if (player.finishedPlace !== null) {
      addLog(state, `${player.name}${finishedTag} finished with Skip Everyone!`, 'action');
      setCue(state, {
        type: 'skip_everyone',
        actorId: player.id,
        card,
        label: `#${winRes.finishedPlace} ${player.name} FINISHED!`,
        ...finMeta,
      });
      advanceTurn(state, 1);
      return finishActionOk(state);
    }
    addLog(state, `${player.name} played Skip Everyone and goes again!`, 'action');
    setCue(state, {
      type: 'skip_everyone',
      actorId: player.id,
      card,
      label: 'SKIP EVERYONE!',
      actorLastCard: player.hand.length === 1 && player.saidUno,
    });
    // Turn stays on current player
    state.turnNumber += 1;
    return finishActionOk(state);
  }

  // Handle Reverse
  if (card.value === 'reverse') {
    state.direction = state.direction === 1 ? -1 : 1;
    if (activeCount === 2 && player.finishedPlace === null) {
      addLog(state, `${player.name} played Reverse (acts as Skip in 2-player) and goes again!`, 'action');
      setCue(state, {
        type: 'reverse',
        actorId: player.id,
        card,
        label: 'REVERSE SKIP!',
        actorLastCard: player.hand.length === 1 && player.saidUno,
      });
      state.turnNumber += 1;
      return finishActionOk(state);
    }
    addLog(state, `${player.name}${finishedTag} reversed play direction!`, 'action');
    setCue(state, {
      type: 'reverse',
      actorId: player.id,
      card,
      label: winRes.finishedPlace
        ? `#${winRes.finishedPlace} ${player.name}! REVERSED!`
        : 'DIRECTION REVERSED!',
      actorLastCard: player.hand.length === 1 && player.saidUno,
      ...finMeta,
    });
    advanceTurn(state, 1);
    return finishActionOk(state);
  }

  // Handle Wild Color Roulette
  if (card.value === 'wild_color_roulette') {
    const targetIdx = getNextActiveIndex(state, state.currentTurnIndex, 1);
    const target = state.players[targetIdx];
    state.currentTurnIndex = targetIdx;
    state.pendingAction = {
      type: 'color_roulette',
      targetPlayerId: target.id,
      playedById: player.id,
    };
    state.turnNumber += 1;
    addLog(state, `${player.name}${finishedTag} hit ${target.name} with COLOR ROULETTE!`, 'danger');
    setCue(state, {
      type: 'roulette',
      actorId: player.id,
      targetId: target.id,
      card,
      label: winRes.finishedPlace
        ? `#${winRes.finishedPlace} ${player.name}! ROULETTE!`
        : 'COLOR ROULETTE!',
      actorLastCard: player.hand.length === 1 && player.saidUno,
      ...finMeta,
    });
    return finishActionOk(state);
  }

  // Handle 7-0 Rule in No Mercy (skip swapping/passing if caster just emptied their hand!)
  if (settings.sevenZeroRule && card.value === '7' && player.finishedPlace === null) {
    const otherActive = getActivePlayers(state).filter((p) => p.id !== player.id);
    if (otherActive.length === 1) {
      // Auto-swap with the only opponent for crisp 2-player flow
      const partner = otherActive[0];
      const temp = player.hand;
      player.hand = partner.hand;
      partner.hand = temp;
      player.saidUno = player.hand.length === 1;
      partner.saidUno = partner.hand.length === 1;
      addLog(state, `${player.name} played a 7 and swapped hands with ${partner.name}!`, 'action');
      setCue(state, {
        type: 'swap',
        actorId: player.id,
        targetId: partner.id,
        card,
        label: `HANDS SWAPPED!`,
      });
      advanceTurn(state, 1);
      return finishActionOk(state);
    }
    if (otherActive.length > 1) {
      state.pendingAction = { type: 'choose_swap_target', playerId: player.id };
      addLog(state, `${player.name} played a 7 — choosing someone to swap hands with!`, 'action');
      setCue(state, {
        type: 'play',
        actorId: player.id,
        card,
        label: 'PICK SWAP TARGET!',
      });
      return finishActionOk(state);
    }
  }

  if (settings.sevenZeroRule && card.value === '0' && player.finishedPlace === null) {
    const activeIndices: number[] = [];
    let cursor = state.currentTurnIndex;
    for (let i = 0; i < activeCount; i += 1) {
      activeIndices.push(cursor);
      cursor = getNextActiveIndex(state, cursor, 1);
    }
    const handsCopy = activeIndices.map((idx) => state.players[idx].hand);
    for (let i = 0; i < activeIndices.length; i += 1) {
      const receiverIdx = activeIndices[(i + 1) % activeIndices.length];
      state.players[receiverIdx].hand = handsCopy[i];
      state.players[receiverIdx].saidUno = state.players[receiverIdx].hand.length === 1;
    }
    addLog(state, `${player.name} played a 0 — EVERYONE passes their hand!`, 'action');
    setCue(state, {
      type: 'pass_all',
      actorId: player.id,
      card,
      label: 'ALL HANDS PASSED!',
    });
    advanceTurn(state, 1);
    return finishActionOk(state);
  }

  // Regular number or Wild
  addLog(
    state,
    `${player.name}${finishedTag} played ${formatCardName(card)}${chosenColor ? ` -> ${chosenColor.toUpperCase()}` : ''}.`,
    winRes.finishedPlace ? 'win' : 'info',
  );
  setCue(state, {
    type: 'play',
    actorId: player.id,
    card,
    chosenColor,
    label: winRes.finishedPlace ? `#${winRes.finishedPlace} ${player.name} FINISHED!` : undefined,
    actorLastCard: player.hand.length === 1 && player.saidUno,
    ...finMeta,
  });
  advanceTurn(state, 1);
  return finishActionOk(state);
}

export function chooseSwapTargetAction(
  state: GameState,
  playerId: string,
  targetId: string,
): ActionResult {
  if (state.phase !== 'playing') return { ok: false, error: 'Game is not active.' };
  if (state.pendingAction?.type !== 'choose_swap_target' || state.pendingAction.playerId !== playerId) {
    return { ok: false, error: 'No swap selection pending.' };
  }
  const actor = state.players.find((p) => p.id === playerId && !p.eliminated && p.finishedPlace === null);
  const target = state.players.find((p) => p.id === targetId && !p.eliminated && p.finishedPlace === null && p.id !== playerId);
  if (!actor || !target) {
    return { ok: false, error: 'Invalid swap target.' };
  }

  const temp = actor.hand;
  actor.hand = target.hand;
  target.hand = temp;
  actor.saidUno = actor.hand.length === 1;
  target.saidUno = target.hand.length === 1;
  state.pendingAction = null;

  addLog(state, `${actor.name} swapped hands with ${target.name}!`, 'action');
  setCue(state, {
    type: 'swap',
    actorId: actor.id,
    targetId: target.id,
    label: `${actor.name} ⇄ ${target.name}`,
  });

  advanceTurn(state, 1);
  return finishActionOk(state);
}

export function resolveColorRouletteAction(
  state: GameState,
  settings: RoomSettings,
  playerId: string,
  chosenColor: CardColor,
  deferHumanDrawAck = false,
): ActionResult {
  if (state.phase !== 'playing') return { ok: false, error: 'Game is not active.' };
  if (state.pendingAction?.type !== 'color_roulette' || state.pendingAction.targetPlayerId !== playerId) {
    return { ok: false, error: 'No color roulette pending for you.' };
  }
  const target = state.players.find((p) => p.id === playerId && !p.eliminated && p.finishedPlace === null);
  if (!target) return { ok: false, error: 'Player not active.' };

  state.activeColor = chosenColor;
  const drawn: UnoCard[] = [];
  let hit = false;
  let safety = 0;

  while (!hit && safety < 35) {
    const card = drawOneCard(state, settings);
    drawn.push(card);
    target.hand.push(card);
    safety += 1;
    if (card.color === chosenColor) {
      hit = true;
    }
    if (settings.mercyLimit > 0 && target.hand.length >= settings.mercyLimit) {
      break;
    }
  }

  target.saidUno = false;
  state.pendingAction = null;

  addLog(
    state,
    `Color Roulette (${chosenColor.toUpperCase()}): ${target.name} drew ${drawn.length} card${drawn.length === 1 ? '' : 's'} and lost their turn!`,
    'danger',
  );
  setCue(state, {
    type: 'roulette',
    targetId: target.id,
    count: drawn.length,
    chosenColor,
    label: `${target.name} drew ${drawn.length}!`,
    drawnCards: drawn,
  });

  checkMercyEliminations(state, settings);
  if (state.phase !== 'playing') return finishActionOk(state);

  if (deferHumanDrawAck && !target.isBot) {
    state.pendingAction = { type: 'acknowledge_drawn_cards', playerId: target.id };
    return finishActionOk(state);
  }

  // Target loses their turn after drawing
  advanceTurn(state, 1);
  return finishActionOk(state);
}

export function drawCardAction(
  state: GameState,
  settings: RoomSettings,
  playerId: string,
  deferHumanDrawAck = false,
): ActionResult {
  if (state.phase !== 'playing') return { ok: false, error: 'Game is not active.' };
  const current = state.players[state.currentTurnIndex];
  if (!current || current.id !== playerId || current.eliminated || current.finishedPlace !== null) {
    return { ok: false, error: 'Not your turn.' };
  }
  if (state.pendingAction) {
    return { ok: false, error: 'Resolve pending action first.' };
  }

  // Accept stacked draw penalty
  if (state.pendingDraw > 0) {
    const count = state.pendingDraw;
    const penaltyDrawn: UnoCard[] = [];
    for (let i = 0; i < count; i += 1) {
      const c = drawOneCard(state, settings);
      current.hand.push(c);
      penaltyDrawn.push(c);
    }
    current.saidUno = false;
    state.pendingDraw = 0;
    state.pendingDrawMin = 0;

    addLog(state, `${current.name} drew ${count} penalty cards!`, 'danger');
    setCue(state, {
      type: 'penalty',
      targetId: current.id,
      count,
      label: `${current.name} +${count}!`,
      drawnCards: penaltyDrawn,
    });

    checkMercyEliminations(state, settings);
    if (state.phase !== 'playing') return finishActionOk(state);

    if (deferHumanDrawAck && !current.isBot) {
      state.pendingAction = { type: 'acknowledge_drawn_cards', playerId: current.id };
      return finishActionOk(state);
    }

    advanceTurn(state, 1);
    return finishActionOk(state);
  }

  // Normal draw (Draw Until Playable vs Draw 1)
  if (settings.drawUntilPlayable) {
    const drawnCards: UnoCard[] = [];
    let lastDrawn: UnoCard | null = null;
    while (drawnCards.length < 30) {
      const card = drawOneCard(state, settings);
      current.hand.push(card);
      current.saidUno = false;
      drawnCards.push(card);
      lastDrawn = card;

      if (settings.mercyLimit > 0 && current.hand.length >= settings.mercyLimit) {
        break;
      }
      if (canPlayCard(state, settings, playerId, card)) {
        break;
      }
    }

    const drawnCount = drawnCards.length;
    addLog(
      state,
      `${current.name} drew ${drawnCount} card${drawnCount === 1 ? '' : 's'} searching for a play.`,
      'info',
    );
    setCue(state, {
      type: 'draw',
      actorId: current.id,
      count: drawnCount,
      label: drawnCount > 1 ? `+${drawnCount} DRAWN` : undefined,
      drawnCards,
    });

    checkMercyEliminations(state, settings);
    if (state.phase !== 'playing') return finishActionOk(state);

    if (lastDrawn && canPlayCard(state, settings, playerId, lastDrawn)) {
      state.pendingAction = {
        type: 'drawn_card_decision',
        playerId: current.id,
        cardId: lastDrawn.id,
      };
      return finishActionOk(state);
    }

    if (deferHumanDrawAck && !current.isBot) {
      state.pendingAction = { type: 'acknowledge_drawn_cards', playerId: current.id };
      return finishActionOk(state);
    }

    advanceTurn(state, 1);
    return finishActionOk(state);
  }

  // Classic UNO Draw 1
  const drawn = drawOneCard(state, settings);
  current.hand.push(drawn);
  current.saidUno = false;

  addLog(state, `${current.name} drew 1 card.`, 'info');
  setCue(state, {
    type: 'draw',
    actorId: current.id,
    count: 1,
    drawnCards: [drawn],
  });

  if (canPlayCard(state, settings, playerId, drawn)) {
    state.pendingAction = {
      type: 'drawn_card_decision',
      playerId: current.id,
      cardId: drawn.id,
    };
    return finishActionOk(state);
  }

  if (deferHumanDrawAck && !current.isBot) {
    state.pendingAction = { type: 'acknowledge_drawn_cards', playerId: current.id };
    return finishActionOk(state);
  }

  advanceTurn(state, 1);
  return finishActionOk(state);
}

export function keepDrawnCardAction(state: GameState, playerId: string): ActionResult {
  if (state.phase !== 'playing') return { ok: false, error: 'Game is not active.' };
  if (state.pendingAction?.type !== 'drawn_card_decision' || state.pendingAction.playerId !== playerId) {
    return { ok: false, error: 'No drawn card decision pending.' };
  }
  state.pendingAction = null;
  const player = state.players.find((p) => p.id === playerId);
  if (player) {
    addLog(state, `${player.name} kept the drawn card and passed.`, 'info');
  }
  advanceTurn(state, 1);
  return finishActionOk(state);
}

export function acknowledgeDrawnAction(state: GameState, playerId: string): ActionResult {
  if (state.phase !== 'playing') return { ok: false, error: 'Game is not active.' };
  if (
    state.pendingAction?.type !== 'acknowledge_drawn_cards' ||
    state.pendingAction.playerId !== playerId
  ) {
    return { ok: false, error: 'No drawn card acknowledgement pending.' };
  }
  state.pendingAction = null;
  advanceTurn(state, 1);
  return finishActionOk(state);
}

export function callUnoAction(
  state: GameState,
  playerId: string,
  settings?: RoomSettings,
): ActionResult {
  if (state.phase !== 'playing') return { ok: false, error: 'Game is not active.' };
  const player = state.players.find((p) => p.id === playerId && !p.eliminated && p.finishedPlace === null);
  if (!player) return { ok: false, error: 'Player not found.' };
  if (player.hand.length > 2) {
    return { ok: false, error: 'You can only call UNO when you have 1 or 2 cards!' };
  }
  if (player.hand.length === 2) {
    const current = state.players[state.currentTurnIndex];
    if (!current || current.id !== playerId) {
      return { ok: false, error: 'Wait until your turn with a playable card or call UNO at 1 card!' };
    }
    if (settings && !player.hand.some((c) => canPlayCard(state, settings, playerId, c))) {
      return { ok: false, error: 'You need at least 1 playable card to pre-arm UNO at 2 cards!' };
    }
  }
  if (player.saidUno) return { ok: true };

  player.saidUno = true;
  addLog(state, `${player.name} shouted UNO!`, 'uno');
  setCue(state, {
    type: 'uno',
    actorId: player.id,
    label: `${player.name}: UNO!`,
  });
  return finishActionOk(state);
}

export function catchUnoAction(
  state: GameState,
  settings: RoomSettings,
  catcherId: string,
  targetId: string,
): ActionResult {
  if (state.phase !== 'playing') return { ok: false, error: 'Game is not active.' };
  if (catcherId === targetId) return { ok: false, error: 'Cannot catch yourself.' };
  const catcher = state.players.find((p) => p.id === catcherId && !p.eliminated);
  const target = state.players.find((p) => p.id === targetId && !p.eliminated && p.finishedPlace === null);
  if (!catcher || !target) return { ok: false, error: 'Invalid player.' };
  if (target.hand.length !== 1 || target.saidUno) {
    return { ok: false, error: `${target.name} is safe!` };
  }

  const c1 = drawOneCard(state, settings);
  const c2 = drawOneCard(state, settings);
  target.hand.push(c1, c2);
  target.saidUno = false;

  addLog(state, `${catcher.name} caught ${target.name} not saying UNO! (+2 penalty)`, 'danger');
  setCue(state, {
    type: 'penalty',
    actorId: catcher.id,
    targetId: target.id,
    count: 2,
    label: `CAUGHT! ${target.name} +2`,
    drawnCards: [c1, c2],
  });

  checkMercyEliminations(state, settings);
  return finishActionOk(state);
}

export function buildClientView(
  roomCode: string,
  settings: RoomSettings,
  state: GameState,
  myId: string,
): ClientGameView {
  const me = state.players.find((p) => p.id === myId);
  const currentPlayer = state.players[state.currentTurnIndex] ?? null;

  const playableCardIds =
    me && state.phase === 'playing' && currentPlayer?.id === myId
      ? me.hand.filter((c) => canPlayCard(state, settings, myId, c)).map((c) => c.id)
      : [];

  const canCatchUnoIds =
    state.phase === 'playing' && me && !me.eliminated
      ? state.players
          .filter(
            (p) =>
              p.id !== myId &&
              !p.eliminated &&
              p.finishedPlace === null &&
              p.hand.length === 1 &&
              !p.saidUno,
          )
          .map((p) => p.id)
      : [];

  const sanitizedCue = state.lastCue
    ? {
        ...state.lastCue,
        drawnCards:
          (state.lastCue.targetId ?? state.lastCue.actorId) === myId
            ? state.lastCue.drawnCards
            : undefined,
      }
    : null;

  return {
    roomCode,
    roomType: 'private',
    matchmakingEndsAt: null,
    settings,
    phase: state.phase,
    myId,
    myHand: me ? me.hand : [],
    players: state.players.map((p) => ({
      id: p.id,
      name: p.name,
      avatar: p.avatar,
      isBot: p.isBot,
      isHost: p.isHost,
      connected: p.connected,
      cardCount: p.hand.length,
      saidUno: p.saidUno,
      eliminated: p.eliminated,
      finishedPlace: p.finishedPlace ?? null,
      wins: p.wins,
    })),
    drawPileCount: state.drawPile.length,
    topDiscard: state.discardPile[state.discardPile.length - 1] ?? null,
    recentDiscards: state.discardPile.slice(-4),
    activeColor: state.activeColor,
    direction: state.direction,
    currentPlayerId: currentPlayer ? currentPlayer.id : null,
    pendingDraw: state.pendingDraw,
    pendingDrawMin: state.pendingDrawMin,
    pendingAction: state.pendingAction,
    winnerId: state.winnerId,
    winReason: state.winReason,
    rankings: state.rankings ?? [],
    turnNumber: state.turnNumber,
    stateVersion: state.stateVersion ?? 1,
    serverTime: Date.now(),
    logs: state.logs,
    chatMessages: [],
    lastCue: sanitizedCue,
    playableCardIds,
    canCatchUnoIds,
  };
}
