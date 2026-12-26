/* L'avvio: si carica il corso, poi la home (o il benvenuto la prima volta). */
'use strict';

// la copertina resta almeno un attimo, poi si apre l'app (un tocco la chiude subito)
function viaCopertina(subito) {
  const s = document.getElementById('splash');
  if (!s || s.dataset.via) return;
  const via = () => { s.classList.add('via'); setTimeout(() => s.remove(), 500); };
  s.dataset.via = '1';
  if (subito) via(); else setTimeout(via, Math.max(0, 1100 - performance.now()));
}
document.getElementById('splash')?.addEventListener('click', () => { delete document.getElementById('splash').dataset.via; viaCopertina(true); });

(async function start() {
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
  disegnaSfondo();
  try { await loadData(); }
  catch (e) {
    appEl.innerHTML = '<div class="loading">Non riesco a caricare il corso.<br>Controlla la connessione.<br><br><button class="btn primary" type="button" onclick="location.reload()">Riprova</button></div>';
    viaCopertina(true);
    return;
  }
  history.replaceState({ d: 0 }, '');
  if (!load(K.course, null)) Welcome(); else Home();
  viaCopertina();
})();
