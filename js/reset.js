// Links the nightly reset steps to the furniture they tidy.
import { state } from './store.js';

const words = (s) => ` ${s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `;

// The furniture a step tidies. `r.piece` is set by hand in Settings: a furniture id, or 'none'.
// Otherwise it is the piece with the longest name found in the step's title, so "Desk chair tech" is the desk chair, not the desk.
export function stepPieces(r) {
  if (r.piece === 'none') return [];
  const picked = r.piece && state.furniture.find((f) => f.id === r.piece);
  if (picked) return [picked];
  const title = words(r.title);
  const found = state.furniture.filter((f) => f.type !== 'door' && f.name.trim() && title.includes(words(f.name)));
  const longest = Math.max(0, ...found.map((f) => f.name.length));
  return found.filter((f) => f.name.length === longest);
}
