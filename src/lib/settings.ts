export type GraphicsQuality = 'eco' | 'high';

export interface UserPreferences {
  nickname: string;
  avatar: string;
  sfxEnabled: boolean;
  voiceEnabled: boolean;
  musicEnabled: boolean;
  musicVolume: number; // 0..1
  defaultCamera: 'cozy' | 'top';
  highlightPlayable: boolean;
  graphicsQuality: GraphicsQuality;
}

const PREFS_KEY = 'uno_master_prefs_v1';

export const DEFAULT_PREFS: UserPreferences = {
  nickname: '',
  avatar: 'crown',
  sfxEnabled: true,
  voiceEnabled: true,
  musicEnabled: true,
  musicVolume: 0.45,
  defaultCamera: 'cozy',
  highlightPlayable: true,
  graphicsQuality: 'eco',
};

export function loadPrefs(): UserPreferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    return { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<UserPreferences>) };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function savePrefs(prefs: UserPreferences): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage errors
  }
}
