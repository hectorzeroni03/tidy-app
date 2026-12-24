// Offline support and updates. A new version waits until this page asks for it, and then the page reloads.
export async function watchForUpdates() {
  const sw = navigator.serviceWorker;
  if (!sw) return;
  const opened = Date.now(), updating = !!sw.controller; // without a controller this is the first visit, not an update
  let reloading = false;
  sw.addEventListener('controllerchange', () => {
    if (!updating || reloading) return;
    reloading = true;
    location.reload();
  });
  const ready = (worker) => {
    if (!worker || !updating) return;
    // Just opened: update right away. Later on someone may be in the middle of something, so ask.
    if (Date.now() - opened < 4000) worker.postMessage('update');
    else offer(() => worker.postMessage('update'));
  };
  try {
    const reg = await sw.register('sw.js', { updateViaCache: 'none' });
    ready(reg.waiting);
    const watch = (worker) => worker?.addEventListener('statechange', () => { if (worker.state === 'installed') ready(worker); });
    watch(reg.installing);
    reg.addEventListener('updatefound', () => watch(reg.installing));
    // A home screen app can stay open for days, so look again when it comes back.
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
  } catch { /* the app still works, just not offline */ }
}

function offer(update) {
  if (document.getElementById('update')) return;
  const bar = document.createElement('div');
  bar.id = 'update'; bar.className = 'update-bar'; bar.setAttribute('role', 'status');
  bar.innerHTML = '<span>A new version is ready.</span><button class="btn small">Update</button>';
  bar.querySelector('button').addEventListener('click', update);
  document.body.append(bar);
}
