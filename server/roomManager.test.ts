import { describe, expect, it, vi } from 'vitest';
import { ChatMessage } from '../shared/types';
import { RoomManager } from './roomManager';

describe('RoomManager Matchmaking & Online Chat', () => {
  it('auto-fills 3 AI bots when 1 solo player starts random matchmaking', () => {
    const updates: number[] = [];
    const manager = new RoomManager(
      () => updates.push(1),
      () => {},
      () => {},
    );

    const { room } = manager.findRandomMatch('sock_1', 'Alex', 'crown', 'classic');
    expect(room.roomType).toBe('random');
    expect(room.state.phase).toBe('lobby');
    expect(room.state.players.length).toBe(1);

    const started = manager.startRandomNow('sock_1');
    expect(started.ok).toBe(true);
    expect(room.state.phase).toBe('playing');
    expect(room.state.players.length).toBe(4);
    expect(room.state.players.filter((p) => p.isBot).length).toBe(3);

    manager.leaveRoom('sock_1', true);
  });

  it('matches 4 human players into the same random lobby and starts immediately', () => {
    const manager = new RoomManager(
      () => {},
      () => {},
      () => {},
    );

    const r1 = manager.findRandomMatch('s1', 'P1', 'crown', 'no_mercy');
    const r2 = manager.findRandomMatch('s2', 'P2', 'flame', 'no_mercy');
    const r3 = manager.findRandomMatch('s3', 'P3', 'bolt', 'no_mercy');
    expect(r1.room.code).toBe(r2.room.code);
    expect(r2.room.code).toBe(r3.room.code);
    expect(r1.room.state.phase).toBe('lobby');

    const r4 = manager.findRandomMatch('s4', 'P4', 'star', 'no_mercy');
    expect(r4.room.code).toBe(r1.room.code);
    expect(r1.room.state.phase).toBe('playing');
    expect(r1.room.state.players.filter((p) => !p.isBot).length).toBe(4);

    ['s1', 's2', 's3', 's4'].forEach((s) => manager.leaveRoom(s, true));
  });

  it('broadcasts sanitized live chat messages in private and random rooms', () => {
    const received: ChatMessage[] = [];
    const manager = new RoomManager(
      () => {},
      () => {},
      (_room, msg) => received.push(msg),
    );

    const { room, playerId } = manager.createRoom('s_host', 'Host', 'crown', 'classic');
    const res = manager.sendChat('s_host', '  Good luck everyone!  ');
    expect(res.ok).toBe(true);
    expect(received.length).toBe(1);
    expect(received[0].text).toBe('Good luck everyone!');

    const view = manager.getClientViewForPlayer(room, playerId);
    expect(view.chatMessages.length).toBe(1);
    expect(view.roomType).toBe('private');

    vi.restoreAllMocks();
    manager.leaveRoom('s_host', true);
  });
});
