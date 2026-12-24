// The page a setup link opens.
import { readCode, applySetup } from './share.js';
import { esc, plural } from './util.js';

const main = document.getElementById('main');
// On iPhone and iPad the home screen app keeps its own data, apart from Safari's, so the rooms have to be pasted in there.
const isIos = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

async function start() {
  let setup;
  try { setup = await readCode(location.href); } catch {
    main.innerHTML = `<header class="page-head"><h1>This link is incomplete</h1></header>
      <section class="card"><p>Part of the link may have been cut off. Ask for it to be sent again.</p>
      <a class="btn" href="./">Open Tidy</a></section>`;
    return;
  }
  main.innerHTML = `<header class="page-head"><h1>Your rooms are ready</h1></header>
  <section class="card"><p style="margin-top:0">Someone set these up for you, so there is nothing to build.</p>
    <div class="stack">${setup.rooms.map((r) => `<div class="reward"><strong>${esc(r.name)}</strong>
      <span>${plural(setup.furniture.filter((f) => f.roomId === r.id).length, 'piece', 'pieces')} of furniture</span></div>`).join('')}</div></section>
  ${isIos ? `<section class="card"><h2>Put them in the app</h2>
    <ol>
      <li><button class="btn primary" id="copy">Copy my rooms</button></li>
      <li>Open <strong>Tidy</strong> from your home screen. Not there yet? In Safari, tap <strong>Share</strong>, then <strong>Add to Home Screen</strong>.</li>
      <li>On the first screen, tap <strong>Paste my rooms</strong>. If you don't see it, it's at the bottom of <strong>My space</strong>.</li>
    </ol></section>
    <button class="link" id="load">Use them in this browser instead</button>`
    : '<button class="btn primary" id="load">Load my rooms</button>'}
  <p class="muted small">This replaces the rooms already in Tidy. Your streak, photos and rewards stay.</p>`;
  document.getElementById('copy')?.addEventListener('click', async (e) => {
    try { await navigator.clipboard.writeText(location.href); e.target.textContent = 'Copied'; }
    catch { prompt('Copy this link', location.href); }
  });
  document.getElementById('load').addEventListener('click', () => {
    applySetup(setup);
    location.replace('./#space');
  });
}
start();
window.addEventListener('hashchange', start);
