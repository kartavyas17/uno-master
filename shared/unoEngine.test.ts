import { describe, expect, it } from 'vitest';
import {
  acknowledgeDrawnAction,
  buildClientView,
  buildSingleDeck,
  callUnoAction,
  canPlayCard,
  catchUnoAction,
  chooseSwapTargetAction,
  defaultSettingsForMode,
  drawCardAction,
  isNumberCard,
  keepDrawnCardAction,
  playCardAction,
  resolveColorRouletteAction,
  startGame,
} from './unoEngine';
import { GameState, Player, UnoCard } from './types';

function makePlayer(id: string, name: string, hand: UnoCard[] = []): Player {
  return {
    id,
    name,
    avatar: 'heart',
    isBot: false,
    isHost: id === 'p1',
    connected: true,
    hand,
    saidUno: false,
    eliminated: false,
    finishedPlace: null,
    wins: 0,
  };
}

function card(id: string, color: UnoCard['color'], value: UnoCard['value']): UnoCard {
  return { id, color, value };
}

describe('UNO & UNO No Mercy Rules Engine', () => {
  it('builds a standard 108-card Classic UNO deck', () => {
    const deck = buildSingleDeck('classic');
    expect(deck.length).toBe(108);
  });

  it('supports custom starting cards and up to 10 players', () => {
    const settings = { ...defaultSettingsForMode('no_mercy'), startingCards: 10 };
    const players = Array.from({ length: 10 }, (_, i) => makePlayer(`p${i + 1}`, `Player ${i + 1}`));
    const state = startGame(players, settings);
    expect(state.players.length).toBe(10);
    for (const p of state.players) {
      expect(p.hand.length).toBe(10);
    }
    expect(state.discardPile.length).toBe(1);
  });

  it('treats Reverse as Skip in 2-player Classic UNO', () => {
    const settings = defaultSettingsForMode('classic');
    const state: GameState = {
      phase: 'playing',
      players: [
        makePlayer('p1', 'Alice', [card('c1', 'red', 'reverse'), card('c2', 'blue', '5')]),
        makePlayer('p2', 'Bob', [card('c3', 'red', '8'), card('c4', 'green', '2')]),
      ],
      drawPile: [card('d1', 'yellow', '1'), card('d2', 'blue', '9')],
      discardPile: [card('top', 'red', '3')],
      activeColor: 'red',
      direction: 1,
      currentTurnIndex: 0,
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

    const res = playCardAction(state, settings, 'p1', 'c1');
    expect(res.ok).toBe(true);
    expect(state.currentTurnIndex).toBe(0); // p1 goes again!
  });

  it('enforces UNO call and allows Catch (+2) when forgotten', () => {
    const settings = defaultSettingsForMode('classic');
    const state: GameState = {
      phase: 'playing',
      players: [
        makePlayer('p1', 'Alice', [card('c1', 'red', '4'), card('c2', 'blue', '9')]),
        makePlayer('p2', 'Bob', [card('c3', 'red', '8'), card('c4', 'green', '2')]),
      ],
      drawPile: [card('d1', 'yellow', '1'), card('d2', 'blue', '7'), card('d3', 'green', '3')],
      discardPile: [card('top', 'red', '3')],
      activeColor: 'red',
      direction: 1,
      currentTurnIndex: 0,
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

    playCardAction(state, settings, 'p1', 'c1');
    expect(state.players[0].hand.length).toBe(1);
    expect(state.players[0].saidUno).toBe(false);
    // Do not announce last card when UNO was not called (lets opponents catch!)
    expect(state.lastCue?.actorLastCard).toBe(false);

    const catchRes = catchUnoAction(state, settings, 'p2', 'p1');
    expect(catchRes.ok).toBe(true);
    expect(state.players[0].hand.length).toBe(3);

    // Cannot pre-arm UNO at 2 cards if neither card is playable
    state.players[1].hand = [card('u1', 'blue', '9'), card('u2', 'green', '8')];
    state.currentTurnIndex = 1;
    expect(callUnoAction(state, 'p2', settings).ok).toBe(false);

    // Can pre-arm UNO at 2 cards when at least 1 card is playable on your turn
    state.players[1].hand = [card('b1', 'red', '5'), card('b2', 'yellow', '6')];
    state.currentTurnIndex = 1;
    expect(callUnoAction(state, 'p2', settings).ok).toBe(true);
    playCardAction(state, settings, 'p2', 'b1');
    expect(state.players[1].hand.length).toBe(1);
    expect(state.players[1].saidUno).toBe(true);
    expect(state.lastCue?.actorLastCard).toBe(true);
    expect(catchUnoAction(state, settings, 'p1', 'p2').ok).toBe(false);
  });

  it('handles UNO No Mercy draw stacking (+2 -> +4 -> +6 -> +10) and blocks lower draw cards', () => {
    const settings = defaultSettingsForMode('no_mercy');
    const state: GameState = {
      phase: 'playing',
      players: [
        makePlayer('p1', 'Alice', [card('c1', 'red', 'draw2'), card('c2', 'red', '5')]),
        makePlayer('p2', 'Bob', [card('b1', 'blue', 'draw2'), card('b2', 'green', 'draw4')]),
        makePlayer('p3', 'Cara', [card('x1', 'wild', 'wild_draw6'), card('x2', 'red', 'draw2')]),
      ],
      drawPile: Array.from({ length: 20 }, (_, i) => card(`d${i}`, 'yellow', '1')),
      discardPile: [card('top', 'red', '3')],
      activeColor: 'red',
      direction: 1,
      currentTurnIndex: 0,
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

    playCardAction(state, settings, 'p1', 'c1'); // +2
    expect(state.pendingDraw).toBe(2);
    expect(state.pendingDrawMin).toBe(2);
    expect(state.currentTurnIndex).toBe(1);

    // Bob can stack +2 or +4
    expect(canPlayCard(state, settings, 'p2', state.players[1].hand[0])).toBe(true);
    expect(canPlayCard(state, settings, 'p2', state.players[1].hand[1])).toBe(true);
    playCardAction(state, settings, 'p2', 'b2'); // +4 -> total 6, min 4
    expect(state.pendingDraw).toBe(6);
    expect(state.pendingDrawMin).toBe(4);
    expect(state.currentTurnIndex).toBe(2);

    // Cara cannot stack +2 on +4, only +6
    expect(canPlayCard(state, settings, 'p3', state.players[2].hand[1])).toBe(false);
    expect(canPlayCard(state, settings, 'p3', state.players[2].hand[0])).toBe(true);
    playCardAction(state, settings, 'p3', 'x1', 'blue'); // +6 -> total 12
    expect(state.pendingDraw).toBe(12);
    expect(state.activeColor).toBe('blue');
    expect(state.currentTurnIndex).toBe(0);

    // Alice has no stackable draw -> accepts 12 penalty
    drawCardAction(state, settings, 'p1');
    expect(state.players[0].hand.length).toBe(1 + 12);
    expect(state.pendingDraw).toBe(0);
    expect(state.currentTurnIndex).toBe(1);
  });

  it('enforces Mercy Rule 25-card knockout and Last Player Standing win', () => {
    const settings = defaultSettingsForMode('no_mercy');
    const bigHand = Array.from({ length: 20 }, (_, i) => card(`h${i}`, 'blue', '1'));
    const state: GameState = {
      phase: 'playing',
      players: [
        makePlayer('p1', 'Alice', [card('a1', 'wild', 'wild_draw6'), card('a2', 'red', '2')]),
        makePlayer('p2', 'Bob', bigHand),
      ],
      drawPile: Array.from({ length: 15 }, (_, i) => card(`d${i}`, 'green', '4')),
      discardPile: [card('top', 'red', '3')],
      activeColor: 'red',
      direction: 1,
      currentTurnIndex: 0,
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

    playCardAction(state, settings, 'p1', 'a1', 'green');
    expect(state.pendingDraw).toBe(6);
    drawCardAction(state, settings, 'p2'); // 20 + 6 = 26 >= 25 -> knocked out!
    expect(state.players[1].eliminated).toBe(true);
    expect(state.phase).toBe('finished');
    expect(state.winnerId).toBe('p1');
  });

  it('handles 7-0 hand swapping and passing, Skip Everyone, and Discard All', () => {
    const settings = defaultSettingsForMode('no_mercy');
    const state: GameState = {
      phase: 'playing',
      players: [
        makePlayer('p1', 'Alice', [card('a1', 'red', '7'), card('a2', 'green', '9')]),
        makePlayer('p2', 'Bob', [card('b1', 'red', '0'), card('b2', 'blue', '1'), card('b3', 'yellow', '4')]),
        makePlayer('p3', 'Cara', [
          card('c1', 'red', 'skip_everyone'),
          card('c2', 'red', 'discard_all'),
          card('c3', 'red', '5'),
          card('c4', 'yellow', '8'),
        ]),
      ],
      drawPile: [card('d1', 'red', '2')],
      discardPile: [card('top', 'red', '3')],
      activeColor: 'red',
      direction: 1,
      currentTurnIndex: 0,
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

    // Play 7 -> choose p3 to swap with
    playCardAction(state, settings, 'p1', 'a1');
    expect(state.pendingAction?.type).toBe('choose_swap_target');
    chooseSwapTargetAction(state, 'p1', 'p3');
    expect(state.players[0].hand.map((c) => c.id)).toEqual(['c1', 'c2', 'c3', 'c4']);
    expect(state.players[2].hand.map((c) => c.id)).toEqual(['a2']);
    expect(state.currentTurnIndex).toBe(1);

    // Bob plays 0 -> all hands pass in direction (+1)
    playCardAction(state, settings, 'p2', 'b1');
    // p1 had [c1..c4], p2 had [b2,b3], p3 had [a2]
    // After +1 pass: p2 gets p1's hand, p3 gets p2's hand, p1 gets p3's hand ([a2])
    expect(state.players[0].hand.map((c) => c.id)).toEqual(['a2']);
    expect(state.players[1].hand.map((c) => c.id)).toEqual(['c1', 'c2', 'c3', 'c4']);
    expect(state.players[2].hand.map((c) => c.id)).toEqual(['b2', 'b3']);
    expect(state.currentTurnIndex).toBe(2);

    // Give Cara a skip_everyone & discard_all test
    state.currentTurnIndex = 1; // Bob has [c1, c2, c3, c4]
    state.activeColor = 'red';
    playCardAction(state, settings, 'p2', 'c1'); // Skip Everyone -> Bob stays current!
    expect(state.currentTurnIndex).toBe(1);

    playCardAction(state, settings, 'p2', 'c2'); // red Discard All -> dumps c2 AND c3!
    expect(state.players[1].hand.map((c) => c.id)).toEqual(['c4']);
    expect(state.activeColor).toBe('red');
  });

  it('handles Wild Color Roulette and Draw Until Playable decision', () => {
    const settings = defaultSettingsForMode('no_mercy');
    const state: GameState = {
      phase: 'playing',
      players: [
        makePlayer('p1', 'Alice', [card('a1', 'wild', 'wild_color_roulette'), card('a2', 'red', '2')]),
        makePlayer('p2', 'Bob', [card('b1', 'yellow', '5'), card('b2', 'yellow', '9')]),
      ],
      drawPile: [
        card('d4', 'blue', '9'),
        card('d3', 'blue', '6'), // hit blue!
        card('d2', 'red', '4'),
        card('d1', 'green', '1'),
      ],
      discardPile: [card('top', 'red', '3')],
      activeColor: 'red',
      direction: 1,
      currentTurnIndex: 0,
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

    playCardAction(state, settings, 'p1', 'a1');
    expect(state.pendingAction?.type).toBe('color_roulette');
    expect(state.currentTurnIndex).toBe(1);

    resolveColorRouletteAction(state, settings, 'p2', 'blue');
    // Draws d1 (green), d2 (red), d3 (blue -> stop!) = 3 drawn cards, total 5 cards, loses turn -> p1's turn!
    expect(state.players[1].hand.length).toBe(5);
    expect(state.activeColor).toBe('blue');
    expect(state.currentTurnIndex).toBe(0);

    // Alice has only red 2, activeColor is blue -> draw until playable -> draws d4 (blue 9) -> decision!
    drawCardAction(state, settings, 'p1');
    expect(state.pendingAction?.type).toBe('drawn_card_decision');
    expect(buildClientView('CODE12', settings, state, 'p1').lastCue?.drawnCards?.map((c) => c.id)).toEqual(['d4']);
    expect(buildClientView('CODE12', settings, state, 'p2').lastCue?.drawnCards).toBeUndefined();
    keepDrawnCardAction(state, 'p1');
    expect(state.pendingAction).toBeNull();
    expect(state.currentTurnIndex).toBe(1);

    // Test deferred human draw acknowledgement (turn pauses until player dismisses preview)
    const classic = defaultSettingsForMode('classic');
    const s2: GameState = {
      phase: 'playing',
      players: [makePlayer('p1', 'Alice', [card('a1', 'yellow', '2')]), makePlayer('p2', 'Bob', [card('b1', 'red', '5')])],
      drawPile: [card('d1', 'green', '9')],
      discardPile: [card('top', 'red', '3')],
      activeColor: 'red',
      direction: 1,
      currentTurnIndex: 0,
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
    drawCardAction(s2, classic, 'p1', true);
    expect(s2.pendingAction?.type).toBe('acknowledge_drawn_cards');
    expect(s2.currentTurnIndex).toBe(0); // Turn stays paused until Alice taps preview!
    acknowledgeDrawnAction(s2, 'p1');
    expect(s2.pendingAction).toBeNull();
    expect(s2.currentTurnIndex).toBe(1);
  });

  it('always opens matches with a non-wild number card and never auto-picks Wild colors', () => {
    const players = [makePlayer('p1', 'Alice'), makePlayer('p2', 'Bob')];
    for (const mode of ['classic', 'no_mercy'] as const) {
      const settings = { ...defaultSettingsForMode(mode), startingCards: 15 };
      for (let run = 0; run < 25; run += 1) {
        const state = startGame(players, settings);
        const top = state.discardPile[0];
        expect(top.color).not.toBe('wild');
        expect(isNumberCard(top.value)).toBe(true);
      }
    }

    const classic = defaultSettingsForMode('classic');
    const wildState: GameState = {
      phase: 'playing',
      players: [
        makePlayer('p1', 'Alice', [card('w1', 'wild', 'wild'), card('r2', 'red', '2')]),
        makePlayer('p2', 'Bob', [card('b5', 'blue', '5')]),
      ],
      drawPile: [card('d1', 'green', '1')],
      discardPile: [card('top', 'red', '3')],
      activeColor: 'red',
      direction: 1,
      currentTurnIndex: 0,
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
    const res = playCardAction(wildState, classic, 'p1', 'w1');
    expect(res.ok).toBe(false);
    expect(wildState.players[0].hand.length).toBe(2);
  });

  it('continues 3+ player match after 1st place wins so remaining players keep playing', () => {
    const settings = defaultSettingsForMode('classic');
    const state: GameState = {
      phase: 'playing',
      players: [
        makePlayer('p1', 'Alice', [card('a1', 'red', '4')]),
        makePlayer('p2', 'Bob', [card('b1', 'red', '7'), card('b2', 'blue', '9')]),
        makePlayer('p3', 'Cara', [card('c1', 'red', '9'), card('c2', 'green', '5')]),
      ],
      drawPile: [card('d1', 'yellow', '1')],
      discardPile: [card('top', 'red', '3')],
      activeColor: 'red',
      direction: 1,
      currentTurnIndex: 0,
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

    // p1 empties hand -> takes 1st place, game stays 'playing' for p2 & p3!
    expect(playCardAction(state, settings, 'p1', 'a1').ok).toBe(true);
    expect(state.phase).toBe('playing');
    expect(state.winnerId).toBe('p1');
    expect(state.players[0].finishedPlace).toBe(1);
    expect(state.players[0].wins).toBe(1);
    expect(state.currentTurnIndex).toBe(1);

    // p2 plays red 7, p3 plays red 9 -> turns skip finished p1!
    expect(playCardAction(state, settings, 'p2', 'b1').ok).toBe(true);
    expect(state.currentTurnIndex).toBe(2);
    expect(playCardAction(state, settings, 'p3', 'c1').ok).toBe(true);
    expect(state.currentTurnIndex).toBe(1); // skips p1!

    // p2 empties final card -> gets 2nd place and match finishes cleanly!
    expect(playCardAction(state, settings, 'p2', 'b2').ok).toBe(true);
    expect(state.phase).toBe('finished');
    expect(state.winnerId).toBe('p1'); // 1st place stays winnerId
    expect(state.players[1].finishedPlace).toBe(2);
    expect(state.players[2].finishedPlace).toBe(3);
  });
});
