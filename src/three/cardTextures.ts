import * as THREE from 'three';
import { CardSuitColor, CardValue } from '../../shared/types';

const textureCache = new Map<string, THREE.CanvasTexture>();
const canvasCache = new Map<string, HTMLCanvasElement>();
const dataUrlCache = new Map<string, string>();
let backTextureCache: THREE.CanvasTexture | null = null;

const SUIT_PALETTES: Record<CardSuitColor, { top: string; bottom: string; accent: string; dark: string }> = {
  red: { top: '#fb3758', bottom: '#a60d2b', accent: '#fda4af', dark: '#5e0618' },
  yellow: { top: '#fde047', bottom: '#d97706', accent: '#fef08a', dark: '#78350f' },
  green: { top: '#22c55e', bottom: '#047857', accent: '#86efac', dark: '#064e3b' },
  blue: { top: '#38bdf8', bottom: '#1d4ed8', accent: '#bae6fd', dark: '#172554' },
  wild: { top: '#2b1e3e', bottom: '#0a0712', accent: '#f472b6', dark: '#07050c' },
};

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function getCornerLabel(value: CardValue): string {
  switch (value) {
    case 'skip':
      return '⊘';
    case 'reverse':
      return '⇄';
    case 'draw2':
      return '+2';
    case 'draw4':
    case 'wild_draw4':
      return '+4';
    case 'wild_reverse_draw4':
      return '⇄+4';
    case 'wild_draw6':
      return '+6';
    case 'wild_draw10':
      return '+10';
    case 'skip_everyone':
      return '⊘⊘';
    case 'discard_all':
      return 'ALL';
    case 'wild':
      return 'W';
    case 'wild_color_roulette':
      return '🎡';
    default:
      return value;
  }
}

function drawFourColorQuadrants(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  tilt = -0.35,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tilt);
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.clip();

  const colors = ['#ef4444', '#eab308', '#22c55e', '#3b82f6'];
  for (let i = 0; i < 4; i += 1) {
    ctx.fillStyle = colors[i];
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, Math.max(rx, ry) * 1.4, (i * Math.PI) / 2, ((i + 1) * Math.PI) / 2);
    ctx.closePath();
    ctx.fill();
  }

  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx - 3, ry - 3, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawMiniCardFan(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  colors: string[],
  cardW = 54,
  cardH = 78,
): void {
  const count = colors.length;
  const startAngle = -((count - 1) * 0.22) / 2;
  for (let i = 0; i < count; i += 1) {
    ctx.save();
    ctx.translate(cx + (i - (count - 1) / 2) * 24, cy + Math.abs(i - (count - 1) / 2) * 8);
    ctx.rotate(startAngle + i * 0.22);
    roundRectPath(ctx, -cardW / 2, -cardH / 2, cardW, cardH, 8);
    ctx.fillStyle = colors[i];
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    ctx.restore();
  }
}

function drawCenterArtwork(
  ctx: CanvasRenderingContext2D,
  color: CardSuitColor,
  value: CardValue,
  w: number,
  h: number,
): void {
  const cx = w / 2;
  const cy = h / 2;
  const palette = SUIT_PALETTES[color];

  // Signature UNO tilted oval
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.36);
  ctx.beginPath();
  ctx.ellipse(0, 0, 175, 245, 0, 0, Math.PI * 2);
  ctx.fillStyle = color === 'wild' ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.16)';
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = color === 'wild' ? 'rgba(244,114,182,0.85)' : 'rgba(255,255,255,0.92)';
  ctx.stroke();
  ctx.restore();

  // Wild backdrop emblem
  if (value === 'wild') {
    drawFourColorQuadrants(ctx, cx, cy, 130, 180);
    return;
  }

  if (value === 'wild_color_roulette') {
    drawFourColorQuadrants(ctx, cx, cy - 18, 125, 125, 0);
    ctx.save();
    ctx.fillStyle = '#0f0a1a';
    ctx.beginPath();
    ctx.arc(cx, cy - 18, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#fde047';
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 38px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', cx, cy - 16);

    ctx.font = '900 38px Outfit, sans-serif';
    ctx.fillStyle = '#fde047';
    ctx.fillText('ROULETTE', cx, cy + 148);
    ctx.restore();
    return;
  }

  if (value === 'wild_draw4') {
    drawMiniCardFan(ctx, cx, cy - 10, ['#ef4444', '#eab308', '#22c55e', '#3b82f6']);
    ctx.save();
    ctx.font = '900 72px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#090710';
    ctx.lineWidth = 10;
    ctx.strokeText('+4', cx, cy + 145);
    ctx.fillText('+4', cx, cy + 145);
    ctx.restore();
    return;
  }

  if (value === 'wild_reverse_draw4') {
    drawFourColorQuadrants(ctx, cx, cy - 28, 108, 108, 0);
    ctx.save();
    ctx.fillStyle = 'rgba(10,7,18,0.86)';
    ctx.beginPath();
    ctx.arc(cx, cy - 28, 66, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 74px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('⇄', cx, cy - 28);

    ctx.font = '900 54px Outfit, sans-serif';
    ctx.fillStyle = '#fde047';
    ctx.fillText('REV +4', cx, cy + 135);
    ctx.restore();
    return;
  }

  if (value === 'wild_draw6' || value === 'wild_draw10') {
    const label = value === 'wild_draw6' ? '+6' : '+10';
    const ringColor = value === 'wild_draw10' ? '#fb7185' : '#facc15';
    drawMiniCardFan(
      ctx,
      cx,
      cy - 35,
      ['#ef4444', '#eab308', '#22c55e', '#3b82f6'],
      50,
      70,
    );
    ctx.save();
    ctx.font = '900 132px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 14;
    ctx.strokeStyle = '#090710';
    ctx.strokeText(label, cx, cy + 95);
    ctx.fillStyle = ringColor;
    ctx.fillText(label, cx, cy + 95);
    ctx.font = '800 30px Outfit, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('NO MERCY', cx, cy + 178);
    ctx.restore();
    return;
  }

  if (value === 'draw2' || value === 'draw4') {
    const count = value === 'draw2' ? 2 : 4;
    const cols = Array.from({ length: count }, () => palette.top);
    drawMiniCardFan(ctx, cx, cy - 28, cols, 64, 92);
    ctx.save();
    ctx.font = '900 88px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 12;
    ctx.strokeStyle = palette.dark;
    ctx.strokeText(`+${count}`, cx, cy + 132);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`+${count}`, cx, cy + 132);
    ctx.restore();
    return;
  }

  if (value === 'skip' || value === 'skip_everyone') {
    ctx.save();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 24;
    ctx.beginPath();
    ctx.arc(cx, cy, 88, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx - 60, cy + 60);
    ctx.lineTo(cx + 60, cy - 60);
    ctx.stroke();

    if (value === 'skip_everyone') {
      ctx.lineWidth = 12;
      ctx.strokeStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(cx, cy, 122, 0, Math.PI * 2);
      ctx.stroke();

      ctx.font = '900 34px Outfit, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('SKIP ALL', cx, cy + 168);
    }
    ctx.restore();
    return;
  }

  if (value === 'reverse') {
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = palette.dark;
    ctx.lineWidth = 12;
    ctx.font = '900 175px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeText('⇄', cx, cy + 6);
    ctx.fillText('⇄', cx, cy + 6);
    ctx.restore();
    return;
  }

  if (value === 'discard_all') {
    drawMiniCardFan(ctx, cx, cy - 25, [palette.accent, '#ffffff', palette.top], 62, 88);
    ctx.save();
    ctx.font = '900 42px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = palette.dark;
    ctx.lineWidth = 9;
    ctx.strokeText('DISCARD', cx, cy + 110);
    ctx.fillText('DISCARD', cx, cy + 110);
    ctx.strokeText('ALL', cx, cy + 158);
    ctx.fillText('ALL', cx, cy + 158);
    ctx.restore();
    return;
  }

  // Standard Number 0 - 9
  ctx.save();
  ctx.font = '900 230px Outfit, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 18;
  ctx.strokeStyle = palette.dark;
  ctx.strokeText(value, cx, cy + 8);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(value, cx, cy + 8);

  if (value === '6' || value === '9') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 55, cy + 115, 110, 14);
  }
  ctx.restore();
}

export function getCardFrontTexture(color: CardSuitColor, value: CardValue): THREE.CanvasTexture {
  const key = `${color}:${value}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const w = 512;
  const h = 768;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const palette = SUIT_PALETTES[color];

  // Outer white card border
  roundRectPath(ctx, 0, 0, w, h, 36);
  ctx.fillStyle = '#f8f7fc';
  ctx.fill();

  // Inner colored body
  roundRectPath(ctx, 20, 20, w - 40, h - 40, 24);
  const grad = ctx.createLinearGradient(0, 20, w, h - 20);
  grad.addColorStop(0, palette.top);
  grad.addColorStop(1, palette.bottom);
  ctx.fillStyle = grad;
  ctx.fill();

  // Subtle top sheen
  ctx.save();
  roundRectPath(ctx, 20, 20, w - 40, h - 40, 24);
  ctx.clip();
  const sheen = ctx.createRadialGradient(w * 0.25, h * 0.15, 20, w * 0.25, h * 0.15, 380);
  sheen.addColorStop(0, 'rgba(255,255,255,0.28)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(20, 20, w - 40, h - 40);
  ctx.restore();

  // Center artwork
  drawCenterArtwork(ctx, color, value, w, h);

  // Corner labels (top-left and rotated bottom-right)
  const corner = getCornerLabel(value);
  const cornerFontSize = corner.length >= 3 ? 42 : 56;
  ctx.save();
  ctx.font = `900 ${cornerFontSize}px Outfit, sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.lineWidth = 7;
  ctx.strokeStyle = palette.dark;
  ctx.strokeText(corner, 42, 38);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(corner, 42, 38);
  ctx.restore();

  ctx.save();
  ctx.translate(w - 42, h - 38);
  ctx.rotate(Math.PI);
  ctx.font = `900 ${cornerFontSize}px Outfit, sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.lineWidth = 7;
  ctx.strokeStyle = palette.dark;
  ctx.strokeText(corner, 0, 0);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(corner, 0, 0);
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  textureCache.set(key, texture);
  canvasCache.set(key, canvas);
  return texture;
}

export function getCardPreviewDataUrl(color: CardSuitColor, value: CardValue): string {
  const key = `${color}:${value}`;
  const cached = dataUrlCache.get(key);
  if (cached) return cached;
  if (!canvasCache.has(key)) {
    getCardFrontTexture(color, value);
  }
  const canvas = canvasCache.get(key);
  if (!canvas) return '';
  const url = canvas.toDataURL('image/png');
  dataUrlCache.set(key, url);
  return url;
}

export function getCardBackTexture(): THREE.CanvasTexture {
  if (backTextureCache) return backTextureCache;

  const w = 512;
  const h = 768;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // White card border
  roundRectPath(ctx, 0, 0, w, h, 36);
  ctx.fillStyle = '#f5effa';
  ctx.fill();

  // Deep obsidian black-gold card back body
  roundRectPath(ctx, 20, 20, w - 40, h - 40, 24);
  const bg = ctx.createLinearGradient(0, 20, w, h - 20);
  bg.addColorStop(0, '#181a24');
  bg.addColorStop(0.5, '#090a10');
  bg.addColorStop(1, '#14161f');
  ctx.fillStyle = bg;
  ctx.fill();

  // Gold filigree inner frame
  roundRectPath(ctx, 38, 38, w - 76, h - 76, 18);
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
  ctx.stroke();

  // Center crimson-gold tilted oval
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate(-0.36);
  ctx.beginPath();
  ctx.ellipse(0, 0, 155, 225, 0, 0, Math.PI * 2);
  const ovalGrad = ctx.createLinearGradient(-150, -180, 150, 180);
  ovalGrad.addColorStop(0, '#dc2626');
  ovalGrad.addColorStop(1, '#7f1d1d');
  ctx.fillStyle = ovalGrad;
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#fbbf24';
  ctx.stroke();
  ctx.restore();

  // UNO MASTER wordmark
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate(-0.22);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 84px Outfit, sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = '#180509';
  ctx.strokeText('UNO', 0, -12);
  ctx.fillStyle = '#fef08a';
  ctx.fillText('UNO', 0, -12);

  ctx.font = '800 30px Outfit, sans-serif';
  ctx.fillStyle = '#fde68a';
  ctx.fillText('★ MASTER ★', 0, 56);
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  backTextureCache = texture;
  return texture;
}
