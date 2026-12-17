type CrazyGamesCallbacks = {
  adStarted?: () => void;
  adFinished?: () => void;
  adError?: (error?: unknown) => void;
};

interface CrazyGamesSDK {
  init?: () => Promise<void>;
  game?: {
    gameplayStart?: () => void;
    gameplayStop?: () => void;
    happytime?: () => void;
    loadingStart?: () => void;
    loadingStop?: () => void;
  };
  ad?: {
    requestAd?: (type: 'midgame' | 'rewarded', callbacks?: CrazyGamesCallbacks) => void;
  };
}

declare global {
  interface Window {
    CrazyGames?: {
      SDK?: CrazyGamesSDK;
    };
  }
}

let initialized = false;
let gameplayActive = false;

export function isCrazyGamesEnv(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.CrazyGames?.SDK) return true;
  try {
    return window.location.hostname.includes('crazygames') || window.self !== window.top;
  } catch {
    return true;
  }
}

export async function initCrazyGames(): Promise<void> {
  if (initialized) return;
  initialized = true;
  try {
    await window.CrazyGames?.SDK?.init?.();
  } catch {
    // Safe fallback outside CrazyGames
  }
}

export function cgGameplayStart(): void {
  if (gameplayActive) return;
  gameplayActive = true;
  try {
    window.CrazyGames?.SDK?.game?.gameplayStart?.();
  } catch {
    // ignore outside CrazyGames
  }
}

export function cgGameplayStop(): void {
  if (!gameplayActive) return;
  gameplayActive = false;
  try {
    window.CrazyGames?.SDK?.game?.gameplayStop?.();
  } catch {
    // ignore outside CrazyGames
  }
}

export function cgHappyTime(): void {
  try {
    window.CrazyGames?.SDK?.game?.happytime?.();
  } catch {
    // ignore outside CrazyGames
  }
}

export function cgRequestMidgameAd(onMute: (muted: boolean) => void, onDone: () => void): void {
  const sdk = window.CrazyGames?.SDK;
  if (!sdk?.ad?.requestAd) {
    onDone();
    return;
  }
  try {
    sdk.ad.requestAd('midgame', {
      adStarted: () => onMute(true),
      adFinished: () => {
        onMute(false);
        onDone();
      },
      adError: () => {
        onMute(false);
        onDone();
      },
    });
  } catch {
    onMute(false);
    onDone();
  }
}

export async function forceLandscapeFullscreen(): Promise<void> {
  if (typeof document === 'undefined') return;
  try {
    const docEl = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void>;
    };
    if (!document.fullscreenElement) {
      if (docEl.requestFullscreen) {
        await docEl.requestFullscreen();
      } else if (docEl.webkitRequestFullscreen) {
        await docEl.webkitRequestFullscreen();
      }
    }
  } catch {
    // Some iframe hosts handle fullscreen on their own container
  }

  try {
    const orient = screen.orientation as ScreenOrientation & {
      lock?: (orientation: string) => Promise<void>;
    };
    if (orient?.lock) {
      await orient.lock('landscape');
    }
  } catch {
    // Orientation lock may require user gesture or native wrapper support
  }
}
