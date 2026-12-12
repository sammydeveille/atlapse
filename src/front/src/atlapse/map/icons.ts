// Shape = type, drawn once per type and state into images for the map
// (and reused by the SVG fallback through the same geometry).
import type { EntryType } from '../data/contract';
import { CLAY, SLATE, TYPE_COLOR } from '../tokens';

export type MarkState = 'normal' | 'faded' | 'light' | 'open';
export const MARK_STATES: MarkState[] = ['normal', 'faded', 'light', 'open'];
export const PIXEL_RATIO = 2;

export function iconSize(state: MarkState): number {
  return state === 'open' ? 40 : state === 'light' ? 20 : 26;
}

export function drawShape(ctx: CanvasRenderingContext2D, type: EntryType, state: MarkState, size: number, paper: string) {
  const c = state === 'open' ? SLATE : TYPE_COLOR[type];
  const s = size;
  const cx = s / 2, cy = s / 2;
  ctx.save();
  ctx.globalAlpha = state === 'faded' ? 0.35 : state === 'light' ? 0.45 : 1;
  if (state === 'open') {
    ctx.beginPath();
    ctx.arc(cx, cy, s / 2 - 1.5, 0, Math.PI * 2);
    ctx.strokeStyle = CLAY;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  const r = state === 'open' ? s * 0.3 : s * 0.38;
  ctx.lineJoin = 'round';
  switch (type) {
    case 'person':
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = c;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();
      break;
    case 'event':
      ctx.beginPath();
      ctx.moveTo(cx, cy - r); ctx.lineTo(cx + r, cy); ctx.lineTo(cx, cy + r); ctx.lineTo(cx - r, cy); ctx.closePath();
      ctx.fillStyle = c;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();
      break;
    case 'work': {
      const h = r * 0.85;
      ctx.fillStyle = c;
      ctx.fillRect(cx - h - 1.5, cy - h - 1.5, 2 * h + 3, 2 * h + 3);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(cx - h, cy - h, 2 * h, 2 * h);
      ctx.fillStyle = c;
      ctx.fillRect(cx - h + 2.5, cy - h + 2.5, 2 * h - 5, 2 * h - 5);
      break;
    }
    case 'place': {
      ctx.beginPath();
      const pr = r * 0.8;
      ctx.arc(cx, cy - pr * 0.35, pr, Math.PI * 0.8, Math.PI * 2.2);
      ctx.lineTo(cx, cy + r);
      ctx.closePath();
      ctx.fillStyle = c;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy - pr * 0.35, pr * 0.35, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      break;
    }
    case 'idea':
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.9, 0, Math.PI * 2);
      ctx.fillStyle = paper;
      ctx.fill();
      ctx.setLineDash([3, 2.2]);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = c;
      ctx.stroke();
      break;
  }
  ctx.restore();
}

export function makeIcon(type: EntryType, state: MarkState, paper: string): { width: number; height: number; data: Uint8ClampedArray } {
  const logical = iconSize(state);
  const px = logical * PIXEL_RATIO;
  const canvas = document.createElement('canvas');
  canvas.width = px;
  canvas.height = px;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(PIXEL_RATIO, PIXEL_RATIO);
  drawShape(ctx, type, state, logical, paper);
  return { width: px, height: px, data: ctx.getImageData(0, 0, px, px).data };
}
