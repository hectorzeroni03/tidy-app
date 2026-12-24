// The "load rooms someone set up for you" form, used on Tonight and in My space.
import { readCode, applySetup } from '../share.js';
import { plural } from '../util.js';
import { go } from '../app.js';

export const loadSetupForm = () => `
  <label class="field">Setup link<input id="setupCode" placeholder="Paste the link you were sent" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
  <p class="small error" id="setupError" role="alert" hidden></p>`;

async function load(text) {
  let setup;
  try { setup = await readCode(text); } catch {
    const err = document.getElementById('setupError');
    if (err) { err.textContent = 'That is not a complete setup link. Copy the whole link and try again.'; err.hidden = false; }
    return;
  }
  if (!confirm(`Load ${plural(setup.rooms.length, 'room', 'rooms')}? This replaces the rooms in this app. Your streak, photos and rewards stay.`)) return;
  applySetup(setup);
  go('space', { roomId: setup.rooms[0].id, sel: null, mode: '3d' });
}

export const loadSetupActions = {
  async pasteSetup() {
    const box = document.getElementById('setupCode');
    // One tap when the browser allows reading the clipboard, otherwise use what was pasted in the box.
    if (!box.value.trim() && navigator.clipboard?.readText) {
      try { box.value = await navigator.clipboard.readText(); } catch { /* not allowed */ }
    }
    if (!box.value.trim()) { box.focus(); return; }
    await load(box.value);
  },
};
