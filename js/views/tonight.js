import { state, update, dayKey, streak, topType, toggleLog, todayChecks, CLEAN_TYPES } from '../store.js';
import { esc, plural, DAYS, fmtDate } from '../util.js';
import { go, setUi } from '../app.js';
import { stepPieces } from '../reset.js';
import { nextReward, unseen, shown } from '../rewards.js';
import { loadSetupForm, loadSetupActions } from './load-setup.js';

export function heatmap(ui) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const start = new Date(today); start.setDate(today.getDate() - today.getDay() - 28); // 5 weeks, Sunday first
  const cells = [];
  for (let i = 0; i < 35; i++) {
    const d = new Date(start); d.setDate(start.getDate() + i);
    const key = dayKey(d), future = d > today, t = topType(key);
    const cls = ['cell', key === dayKey(today) ? 'today' : '', future ? 'future' : '', ui.dayDetail === key ? 'picked' : ''].join(' ');
    const label = future ? '' : `${fmtDate(key)}: ${(state.log[key] || []).map((id) => CLEAN_TYPES.find((c) => c.id === id)?.label).join(', ') || 'nothing logged'}`;
    cells.push(future ? `<span class="${cls}"></span>`
      : `<button class="${cls}" style="background:${t ? t.color : '#E6E9E4'}" data-act="day" data-day="${key}" aria-label="${esc(label)}"></button>`);
  }
  const s = streak();
  const next = nextReward();
  let detail = '';
  if (ui.dayDetail) {
    const list = (state.log[ui.dayDetail] || []).map((id) => CLEAN_TYPES.find((c) => c.id === id)?.label);
    detail = `<p class="day-detail">${fmtDate(ui.dayDetail)}: ${list.length ? esc(list.join(', ')) : 'nothing logged'}</p>`;
  }
  return `<section class="card heat">
    <div class="heat-head">
      <div><div class="big">${s}</div><div class="muted">day streak</div></div>
      <div class="muted right">${next ? `${plural(next.days - s, 'day', 'days')} to unlock<br>${shown(next).icon} ${shown(next).name}` : 'Everything unlocked'}</div>
    </div>
    <div class="dow">${DAYS.map((d) => `<span>${d[0]}</span>`).join('')}</div>
    <div class="grid7">${cells.join('')}</div>
    ${detail}
    <div class="legend">${CLEAN_TYPES.map((c) => `<span><i style="background:${c.color}"></i>${c.label}</span>`).join('')}</div>
  </section>`;
}

export function render(ui) {
  const done = todayChecks();
  const spots = state.resetSpots;
  const count = spots.filter((r) => done[r.id]).length;
  const all = spots.length > 0 && count === spots.length;
  const todayLog = state.log[dayKey()] || [];
  // Messy pieces that a step still to do will clear are shown on that step. The rest get their own list.
  const willClear = (r) => (done[r.id] ? [] : stepPieces(r).filter((f) => state.messy[f.id]));
  const covered = new Set(spots.flatMap(willClear));
  const messy = state.furniture.filter((f) => state.messy[f.id] && !covered.has(f));
  const isDropDay = new Date().getDay() === state.dropDay;
  const fresh = unseen();
  return `
  <header class="page-head"><div class="eyebrow">Your goal</div><h1>${esc(state.goal)}</h1></header>
  ${fresh.length ? `<section class="card celebrate"><div><strong>You unlocked something!</strong>${fresh.map((r) => `<div>${r.icon} ${r.name}</div>`).join('')}</div>
     <button class="link" data-act="seen">See it</button></section>` : ''}
  ${state.welcomed ? '' : `<section class="card stack"><h2>Did someone set up your rooms?</h2>
    ${loadSetupForm()}
    <div class="row"><button class="btn primary" data-act="pasteSetup">Paste my rooms</button>
    <button class="link" data-act="skipSetup">No, hide this</button></div></section>`}
  ${heatmap(ui)}
  <section class="card">
    <div class="row-between"><h2>Tonight's reset</h2><span class="muted">${count} of ${spots.length}</span></div>
    <div class="stack">
    ${spots.map((r) => `<button class="check ${done[r.id] ? 'done' : ''}" data-act="check" data-id="${r.id}" aria-pressed="${!!done[r.id]}">
        <span class="dot"></span><span><strong>${esc(r.title)}</strong><small>${esc(r.steps)}</small>${willClear(r).length ? '<em class="mess-tag">Messy now. Checking this off clears it.</em>' : ''}</span></button>`).join('')}
    ${spots.length ? '' : '<p class="muted">No reset spots yet. Add some in Settings.</p>'}
    </div>
    ${all ? '<div class="done-banner">Done for tonight. Today\'s square is filled in.</div>' : ''}
  </section>
  ${messy.length ? `<section class="card warn"><h2>Also messy</h2><p class="muted small">Extra, if you have the energy. These don't count toward tonight's reset.</p>
    <div class="stack">${messy.map((f) => `<div class="row-between"><button class="link" data-act="showMessy" data-id="${f.id}">${esc(f.name)}</button>
      <button class="btn small" data-act="tidied" data-id="${f.id}" aria-label="${esc(f.name)} is tidy now">Mark tidy</button></div>`).join('')}</div></section>` : ''}
  <section class="card">
    <h2>Did something else today?</h2>
    <div class="chips">${CLEAN_TYPES.filter((c) => c.id !== 'reset').map((c) =>
      `<button class="chip ${todayLog.includes(c.id) ? 'on' : ''}" data-act="log" data-type="${c.id}" aria-pressed="${todayLog.includes(c.id)}">
        <i style="background:${c.color}"></i>${c.label}</button>`).join('')}</div>
  </section>
  <section class="card soft">${isDropDay ? '<strong>It\'s drop basket day.</strong> Give everything in it a home, or toss it.' :
    `Drop basket: clear it on ${DAYS[state.dropDay]}.`}</section>`;
}

export const actions = {
  ...loadSetupActions,
  skipSetup() { update((s) => { s.welcomed = true; }); },
  check(el) {
    const id = el.dataset.id, today = dayKey();
    update((s) => {
      if (s.checks.day !== today) s.checks = { day: today, done: {} };
      s.checks.done[id] = !s.checks.done[id];
      // Checking a step clears the mess on its furniture. Unchecking it, after a wrong tap, puts the mess back.
      const cleared = (s.checks.cleared ||= {});
      if (s.checks.done[id]) {
        cleared[id] = stepPieces(s.resetSpots.find((r) => r.id === id)).map((f) => f.id).filter((f) => s.messy[f]);
        cleared[id].forEach((f) => delete s.messy[f]);
      } else {
        (cleared[id] || []).forEach((f) => { if (s.furniture.some((x) => x.id === f)) s.messy[f] = true; });
        delete cleared[id];
      }
      const all = s.resetSpots.every((r) => s.checks.done[r.id]);
      const list = s.log[today] ? [...s.log[today]] : [];
      const has = list.includes('reset');
      if (all && !has) list.push('reset');
      if (!all && has) list.splice(list.indexOf('reset'), 1);
      if (list.length) s.log[today] = list; else delete s.log[today];
    });
  },
  log(el) { toggleLog(el.dataset.type); },
  day(el, e) { setUi({ dayDetail: e && el.dataset.day }); },
  seen() {
    const ids = unseen().map((r) => r.id);
    update((s) => s.seenRewards.push(...ids));
    if (ids.length === 1 && ids[0] === 'calm') go('progress'); else go('space', { mode: '3d', sel: null, found: null }); // the colors are picked in Progress
  },
  tidied(el) { update((s) => { delete s.messy[el.dataset.id]; }); },
  showMessy(el) {
    const f = state.furniture.find((x) => x.id === el.dataset.id);
    go('space', { roomId: f.roomId, sel: f.id });
  },
};
