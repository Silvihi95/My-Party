(function () {
  if (!('serviceWorker' in navigator) || !isSecureContext) return;
  const script = document.currentScript;
  const url = new URL('sw.js', script.src);
  window.addEventListener('load', async () => {
    try {
      const before = navigator.serviceWorker.controller;
      const registration = await navigator.serviceWorker.register(url);
      if (before) navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (document.getElementById('party-update')) return;
        const notice = document.createElement('aside');
        notice.id = 'party-update'; notice.className = 'party-result-link';
        const button = document.createElement('button');
        button.type = 'button'; button.textContent = 'Neue Version laden';
        button.onclick = () => location.reload();
        notice.append(button); document.body.append(notice);
      });
      registration.update().catch(() => {});
    } catch { /* Auf diesem Ursprung ist kein Offline-Start verfügbar. */ }
  });
})();
