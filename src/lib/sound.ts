import { CardColor, ClientGameView, GameAnimationCue } from '../../shared/types';

const COLOR_WORDS: Record<CardColor, string> = {
  red: 'Red',
  yellow: 'Yellow',
  green: 'Green',
  blue: 'Blue',
};

class SoundEffects {
  private ctx: AudioContext | null = null;
  private musicTimer: ReturnType<typeof setInterval> | null = null;
  private musicStep = 0;
  private musicPlaying = false;

  public sfxEnabled = true;
  public voiceEnabled = true;
  public musicEnabled = true;
  public musicVolume = 0.45;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  unlock(): void {
    this.ensureContext();
    if (this.musicEnabled && !this.musicPlaying) {
      this.startMusic();
    }
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainVal = 0.08,
    delay = 0,
  ): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  private musicNote(freq: number, duration: number, gainVal: number): void {
    if (!this.musicEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1150, now);

    const peak = Math.max(0.002, gainVal * this.musicVolume);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  startMusic(): void {
    if (!this.musicEnabled || this.musicTimer) return;
    this.musicPlaying = true;
    // Cozy Fmaj7 -> Dm7 -> Bbmaj7 -> C6 gentle music-box arpeggio
    const pattern = [
      349.23, 440.0, 523.25, 659.25, // Fmaj7
      293.66, 440.0, 523.25, 698.46, // Dm7
      233.08, 349.23, 440.0, 587.33, // Bbmaj7
      261.63, 329.63, 440.0, 523.25, // C6
    ];
    this.musicTimer = setInterval(() => {
      if (!this.musicEnabled) return;
      const freq = pattern[this.musicStep % pattern.length];
      this.musicNote(freq, 0.72, 0.045);
      if (this.musicStep % 4 === 0) {
        this.musicNote(freq * 0.5, 1.35, 0.032);
      }
      this.musicStep += 1;
    }, 520);
  }

  stopMusic(): void {
    this.musicPlaying = false;
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  syncPreferences(opts: {
    sfxEnabled: boolean;
    voiceEnabled: boolean;
    musicEnabled: boolean;
    musicVolume: number;
  }): void {
    this.sfxEnabled = opts.sfxEnabled;
    this.voiceEnabled = opts.voiceEnabled;
    this.musicEnabled = opts.musicEnabled;
    this.musicVolume = opts.musicVolume;
    if (!opts.musicEnabled) {
      this.stopMusic();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } else if (!this.musicPlaying) {
      this.startMusic();
    }
  }

  speak(text: string, interrupt = false): void {
    if (!this.voiceEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }
    try {
      if (interrupt) {
        window.speechSynthesis.cancel();
      }
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = 1.04;
      utter.pitch = 1.08;
      utter.volume = 0.92;
      const voices = window.speechSynthesis.getVoices();
      const preferred = voices.find(
        (v) =>
          v.lang.startsWith('en') &&
          (v.name.includes('Natural') || v.name.includes('Zira') || v.name.includes('Google')),
      );
      if (preferred) utter.voice = preferred;
      window.speechSynthesis.speak(utter);
    } catch {
      // ignore speech synthesis restrictions
    }
  }

  dealTick(): void {
    this.tone(540 + Math.random() * 90, 0.05, 'triangle', 0.045);
  }

  countdownBeep(finalGo = false): void {
    this.tone(finalGo ? 880 : 520, finalGo ? 0.25 : 0.12, 'sine', 0.09);
  }

  yourTurnChime(): void {
    this.tone(587.33, 0.12, 'sine', 0.07);
    this.tone(880, 0.18, 'sine', 0.075, 0.08);
  }

  playCard(): void {
    this.tone(440, 0.09, 'triangle', 0.09);
    this.tone(660, 0.11, 'sine', 0.06, 0.03);
  }

  drawCard(): void {
    this.tone(310, 0.08, 'sine', 0.06);
  }

  unoShout(): void {
    this.tone(587.33, 0.14, 'triangle', 0.1);
    this.tone(880, 0.24, 'triangle', 0.11, 0.08);
  }

  penalty(): void {
    this.tone(210, 0.16, 'sawtooth', 0.07);
    this.tone(155, 0.26, 'sawtooth', 0.08, 0.1);
  }

  knockout(): void {
    this.tone(140, 0.3, 'sawtooth', 0.1);
    this.tone(95, 0.45, 'triangle', 0.11, 0.15);
  }

  reaction(): void {
    this.tone(720, 0.08, 'sine', 0.05);
    this.tone(960, 0.12, 'sine', 0.05, 0.06);
  }

  win(): void {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      this.tone(f, 0.24, 'triangle', 0.09, idx * 0.1);
    });
  }

  announceCue(cue: GameAnimationCue, view: ClientGameView): void {
    const actorName = cue.actorId
      ? view.players.find((p) => p.id === cue.actorId)?.name ?? 'Player'
      : '';
    const colorWord = cue.chosenColor ? COLOR_WORDS[cue.chosenColor] : '';

    // 1. Play SFX
    switch (cue.type) {
      case 'uno':
        this.unoShout();
        break;
      case 'penalty':
      case 'roulette':
        this.penalty();
        break;
      case 'knockout':
        this.knockout();
        break;
      case 'win':
        this.win();
        break;
      case 'draw':
        this.drawCard();
        break;
      default:
        this.playCard();
    }

    // 2. Build spoken voice line
    const parts: string[] = [];
    const card = cue.card;

    if (cue.type === 'win') {
      parts.push(`${actorName} wins!`);
    } else if (cue.finishedPlace && cue.finishedPlayerId) {
      const finName =
        view.players.find((p) => p.id === cue.finishedPlayerId)?.name ?? actorName;
      this.win();
      parts.push(`${finName} takes place ${cue.finishedPlace}!`);
    } else if (cue.type === 'knockout') {
      const targetName = cue.targetId
        ? view.players.find((p) => p.id === cue.targetId)?.name ?? 'Player'
        : 'Player';
      parts.push(`Mercy knockout! ${targetName} is out!`);
    } else if (cue.type === 'uno') {
      parts.push('UNO!');
    } else if (card) {
      switch (card.value) {
        case 'draw2':
          parts.push('Plus Two!');
          break;
        case 'draw4':
          parts.push('Plus Four!');
          break;
        case 'wild_draw4':
          parts.push(
            colorWord ? `Plus Four! And selected color is ${colorWord}!` : 'Plus Four!',
          );
          break;
        case 'wild_reverse_draw4':
          parts.push(
            colorWord
              ? `Reverse Plus Four! And selected color is ${colorWord}!`
              : 'Reverse Plus Four!',
          );
          break;
        case 'wild_draw6':
          parts.push(colorWord ? `Plus Six! And selected color is ${colorWord}!` : 'Plus Six!');
          break;
        case 'wild_draw10':
          parts.push(colorWord ? `Plus Ten! And selected color is ${colorWord}!` : 'Plus Ten!');
          break;
        case 'wild':
          parts.push(colorWord ? `Wild! Selected color is ${colorWord}!` : 'Wild card!');
          break;
        case 'wild_color_roulette':
          parts.push('Color Roulette!');
          break;
        case 'skip_everyone':
          parts.push('Skip Everyone!');
          break;
        case 'skip':
          parts.push('Skip!');
          break;
        case 'reverse':
          parts.push('Reverse!');
          break;
        case 'discard_all':
          parts.push('Discard All!');
          break;
        default:
          if (cue.type === 'swap') parts.push('Hands swapped!');
          if (cue.type === 'pass_all') parts.push('Pass all hands!');
          break;
      }
    } else if (cue.type === 'roulette' && colorWord) {
      parts.push(`Color Roulette! Selected color is ${colorWord}!`);
    } else if (cue.type === 'swap') {
      parts.push('Hands swapped!');
    }

    if (parts.length > 0) {
      this.speak(parts.join(' '), false);
    }
  }
}

export const sfx = new SoundEffects();
