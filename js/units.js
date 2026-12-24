// Sizes are stored in cm and shown in inches or cm.
import { state } from './store.js';

export const unit = () => state.units || (/-(US|LR|MM)$/i.test(navigator.language) ? 'in' : 'cm');
export const toUnit = (cm) => (unit() === 'in' ? Math.round(cm / 2.54) : Math.round(cm));
export const fromUnit = (n) => (unit() === 'in' ? Math.round(n * 2.54) : Math.round(n));
export const STEP = () => (unit() === 'in' ? 1 : 5);

// 80 in reads as 6'8", which is easier to picture. Short sizes stay in inches.
export function showSize(cm) {
  if (unit() === 'cm') return `${Math.round(cm)} cm`;
  const n = toUnit(cm);
  return n < 36 ? `${n}"` : `${Math.floor(n / 12)}'${n % 12 ? `${n % 12}"` : ''}`;
}
export const showDims = (w, d) => `${showSize(w)} × ${showSize(d)}`;
