import express from 'express';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Server } from 'socket.io';
import { CardColor, GameMode, RoomSettings } from '../shared/types';
import { Room, RoomManager } from './roomManager';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
  pingInterval: 10000,
  pingTimeout: 25000,
  transports: ['websocket', 'polling'],
  perMessageDeflate: false,
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'uno-master' });
});

if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

function broadcastRoom(room: Room): void {
  for (const [playerId, socketId] of room.playerToSocket.entries()) {
    const view = manager.getClientViewForPlayer(room, playerId);
    io.to(socketId).emit('game_state', view);
  }
}

const manager = new RoomManager(
  (room) => broadcastRoom(room),
  (room, reaction) => {
    for (const socketId of room.playerToSocket.values()) {
      io.to(socketId).emit('reaction', reaction);
    }
  },
  (room, msg) => {
    for (const socketId of room.playerToSocket.values()) {
      io.to(socketId).emit('chat_message', msg);
    }
  },
);

io.on('connection', (socket) => {
  socket.on(
    'create_room',
    (
      payload: { name: string; avatar: string; mode?: GameMode },
      ack?: (res: { ok: boolean; roomCode?: string; playerId?: string; error?: string }) => void,
    ) => {
      manager.leaveRoom(socket.id, true);
      const { room, playerId } = manager.createRoom(
        socket.id,
        payload?.name ?? 'Player 1',
        payload?.avatar ?? 'crown',
        payload?.mode ?? 'classic',
      );
      ack?.({ ok: true, roomCode: room.code, playerId });
      broadcastRoom(room);
    },
  );

  socket.on(
    'find_random_match',
    (
      payload: { name: string; avatar: string; mode?: GameMode },
      ack?: (res: { ok: boolean; roomCode?: string; playerId?: string; error?: string }) => void,
    ) => {
      manager.leaveRoom(socket.id, true);
      const { room, playerId } = manager.findRandomMatch(
        socket.id,
        payload?.name ?? 'Player',
        payload?.avatar ?? 'bolt',
        payload?.mode ?? 'classic',
      );
      ack?.({ ok: true, roomCode: room.code, playerId });
      broadcastRoom(room);
    },
  );

  socket.on('start_random_now', (ack?: (res: { ok: boolean; error?: string }) => void) => {
    const res = manager.startRandomNow(socket.id);
    if (!res.ok) {
      ack?.({ ok: false, error: res.error });
      return;
    }
    ack?.({ ok: true });
    broadcastRoom(res.room);
  });

  socket.on(
    'create_single_player',
    (
      payload: {
        name: string;
        avatar: string;
        botCount: number;
        settings: Partial<RoomSettings> & { mode: GameMode };
      },
      ack?: (res: { ok: boolean; roomCode?: string; playerId?: string; error?: string }) => void,
    ) => {
      manager.leaveRoom(socket.id, true);
      const { room, playerId } = manager.createSinglePlayer(
        socket.id,
        payload?.name ?? 'You',
        payload?.avatar ?? 'heart',
        payload?.botCount ?? 1,
        payload?.settings ?? { mode: 'classic' },
      );
      ack?.({ ok: true, roomCode: room.code, playerId });
      broadcastRoom(room);
    },
  );

  socket.on(
    'join_room',
    (
      payload: { code: string; name: string; avatar: string; reconnectPlayerId?: string },
      ack?: (res: { ok: boolean; roomCode?: string; playerId?: string; error?: string }) => void,
    ) => {
      const res = manager.joinRoom(
        socket.id,
        payload?.code ?? '',
        payload?.name ?? 'Player 2',
        payload?.avatar ?? 'bolt',
        payload?.reconnectPlayerId,
      );
      if (!res.ok) {
        ack?.({ ok: false, error: res.error });
        return;
      }
      ack?.({ ok: true, roomCode: res.room.code, playerId: res.playerId });
      broadcastRoom(res.room);
    },
  );

  socket.on('update_settings', (patch: Partial<RoomSettings>, ack?: (res: { ok: boolean; error?: string }) => void) => {
    const res = manager.updateSettings(socket.id, patch);
    if (!res.ok) {
      ack?.({ ok: false, error: res.error });
      return;
    }
    ack?.({ ok: true });
    broadcastRoom(res.room);
  });

  socket.on('add_bot', (ack?: (res: { ok: boolean; error?: string }) => void) => {
    const res = manager.addBot(socket.id);
    if (!res.ok) {
      ack?.({ ok: false, error: res.error });
      return;
    }
    ack?.({ ok: true });
    broadcastRoom(res.room);
  });

  socket.on('remove_player', (targetId: string, ack?: (res: { ok: boolean; error?: string }) => void) => {
    const res = manager.removePlayerOrBot(socket.id, targetId);
    if (!res.ok) {
      ack?.({ ok: false, error: res.error });
      return;
    }
    ack?.({ ok: true });
    broadcastRoom(res.room);
  });

  socket.on('start_match', (ack?: (res: { ok: boolean; error?: string }) => void) => {
    const res = manager.startMatch(socket.id);
    if (!res.ok) {
      ack?.({ ok: false, error: res.error });
      return;
    }
    ack?.({ ok: true });
    broadcastRoom(res.room);
  });

  socket.on('return_to_lobby', (ack?: (res: { ok: boolean; error?: string }) => void) => {
    const res = manager.returnToLobby(socket.id);
    if (!res.ok) {
      ack?.({ ok: false, error: res.error });
      return;
    }
    ack?.({ ok: true });
    broadcastRoom(res.room);
  });

  socket.on(
    'play_card',
    (payload: { cardId: string; chosenColor?: CardColor }, ack?: (res: { ok: boolean; error?: string }) => void) => {
      const res = manager.playCard(socket.id, payload.cardId, payload.chosenColor);
      if (!res.ok || !res.room) {
        ack?.({ ok: false, error: res.error });
        return;
      }
      ack?.({ ok: true });
      broadcastRoom(res.room);
    },
  );

  socket.on('draw_card', (ack?: (res: { ok: boolean; error?: string }) => void) => {
    const res = manager.drawCard(socket.id);
    if (!res.ok || !res.room) {
      ack?.({ ok: false, error: res.error });
      return;
    }
    ack?.({ ok: true });
    broadcastRoom(res.room);
  });

  socket.on('keep_drawn_card', (ack?: (res: { ok: boolean; error?: string }) => void) => {
    const res = manager.keepDrawnCard(socket.id);
    if (!res.ok || !res.room) {
      ack?.({ ok: false, error: res.error });
      return;
    }
    ack?.({ ok: true });
    broadcastRoom(res.room);
  });

  socket.on('acknowledge_drawn_cards', (ack?: (res: { ok: boolean; error?: string }) => void) => {
    const res = manager.acknowledgeDrawnCards(socket.id);
    if (!res.ok || !res.room) {
      ack?.({ ok: false, error: res.error });
      return;
    }
    ack?.({ ok: true });
    broadcastRoom(res.room);
  });

  socket.on('ping_check', (clientTs: number, ack?: (ts: number) => void) => {
    ack?.(clientTs);
  });

  socket.on('request_sync', (ack?: (res: { ok: boolean }) => void) => {
    const found = manager.getRoomBySocket(socket.id);
    if (!found) {
      ack?.({ ok: false });
      return;
    }
    const view = manager.getClientViewForPlayer(found.room, found.playerId);
    socket.emit('game_state', view);
    ack?.({ ok: true });
  });

  socket.on('choose_swap_target', (targetId: string, ack?: (res: { ok: boolean; error?: string }) => void) => {
    const res = manager.chooseSwapTarget(socket.id, targetId);
    if (!res.ok || !res.room) {
      ack?.({ ok: false, error: res.error });
      return;
    }
    ack?.({ ok: true });
    broadcastRoom(res.room);
  });

  socket.on('resolve_color_roulette', (chosenColor: CardColor, ack?: (res: { ok: boolean; error?: string }) => void) => {
    const res = manager.resolveColorRoulette(socket.id, chosenColor);
    if (!res.ok || !res.room) {
      ack?.({ ok: false, error: res.error });
      return;
    }
    ack?.({ ok: true });
    broadcastRoom(res.room);
  });

  socket.on('call_uno', (ack?: (res: { ok: boolean; error?: string }) => void) => {
    const res = manager.callUno(socket.id);
    if (!res.ok || !res.room) {
      ack?.({ ok: false, error: res.error });
      return;
    }
    ack?.({ ok: true });
    broadcastRoom(res.room);
  });

  socket.on('catch_uno', (targetId: string, ack?: (res: { ok: boolean; error?: string }) => void) => {
    const res = manager.catchUno(socket.id, targetId);
    if (!res.ok || !res.room) {
      ack?.({ ok: false, error: res.error });
      return;
    }
    ack?.({ ok: true });
    broadcastRoom(res.room);
  });

  socket.on('send_reaction', (payload: { emoji: string; text: string }) => {
    manager.sendReaction(socket.id, payload.emoji, payload.text);
  });

  socket.on('send_chat', (text: string, ack?: (res: { ok: boolean; error?: string }) => void) => {
    const res = manager.sendChat(socket.id, text);
    ack?.(res);
  });

  socket.on('leave_room', () => {
    manager.leaveRoom(socket.id, true);
  });

  socket.on('disconnect', () => {
    manager.leaveRoom(socket.id, false);
  });
});

const PORT = Number(process.env.PORT ?? 3001);
server.listen(PORT, '0.0.0.0', () => {
  console.log(`UNO Master server listening on http://localhost:${PORT}`);
});
