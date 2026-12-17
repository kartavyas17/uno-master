import { io, Socket } from 'socket.io-client';

let socketInstance: Socket | null = null;

function resolveServerUrl(): string | undefined {
  const configured = (import.meta.env.VITE_SERVER_URL ?? '').trim();
  if (configured) return configured;
  return undefined;
}

export function getSocket(): Socket {
  if (!socketInstance) {
    const serverUrl = resolveServerUrl();
    socketInstance = io(serverUrl, {
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 450,
      reconnectionDelayMax: 3000,
      timeout: 15000,
      transports: ['websocket', 'polling'],
    });
  }
  return socketInstance;
}

const SESSION_KEY = 'uno_master_session_v1';

export interface SavedSession {
  roomCode: string;
  playerId: string;
  name: string;
  avatar: string;
}

export function saveSession(data: SavedSession): void {
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(data));
  } catch {
    // ignore storage quota issues
  }
}

export function loadSession(): SavedSession | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as SavedSession;
  } catch {
    return null;
  }
}

export function clearSession(): void {
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
}
