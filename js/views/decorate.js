// Buttons for the choices that rewards unlock. Used in My space and Progress.
import { state, update } from '../store.js';
import { esc } from '../util.js';
import { OPTIONS, has, pick } from '../rewards.js';

export const choices = (key) => `<div role="group" aria-label="${OPTIONS[key].label}"><h3>${OPTIONS[key].label}</h3><div class="chips">${OPTIONS[key].list.map(([v, label, color]) =>
  `<button class="chip ${pick(key) === v ? 'on' : ''}" data-act="look" data-key="${key}" data-value="${v}" aria-pressed="${pick(key) === v}">${color ? `<i style="background:${color}"></i>` : ''}${label}</button>`).join('')}</div></div>`;

const ROOM_KEYS = ['pet', 'wall', 'rug', 'lights', 'night', 'view'];
export function decorateCard(keep) {
  const keys = ROOM_KEYS.filter((k) => has(OPTIONS[k].reward));
  if (!keys.length) return '';
  return `<details class="card" ${keep}><summary>Decorate</summary>
    ${keys.map((k) => choices(k) + (k === 'pet' && pick('pet') !== 'none'
      ? `<label class="field">Pet's name<input value="${esc(state.look.petName || '')}" maxlength="20" placeholder="Give it a name" data-change="petName"></label>` : '')).join('')}
  </details>`;
}
export const lookActions = {
  look(el) { update((s) => { s.look = { ...s.look, [el.dataset.key]: el.dataset.value }; }); },
  petName(el) { update((s) => { s.look = { ...s.look, petName: el.value.trim() }; }); },
};
