import { h, toast, ask, dialog } from './ui.js';
import { Store } from './store.js';
import { Sync } from './sync.js';
import { client, loginView, passwordForm } from './auth.js';
import { today, isISO } from './logic.js';
import { dayView } from './views/day.js';
import { routinesView, routineView } from './views/routines.js';
import { calendarView } from './views/calendar.js';
import { progressView } from './views/progress.js';
import { settingsView } from './views/settings.js';

const main = document.getElementById('main'), nav = document.getElementById('nav'), status = document.getElementById('status');
const USER = 'gym.user';
let user = null, store = null, sync = null, shownDay = today(), waiting = false;

const ROUTES = {
  hoy: [(c) => dayView(c, today()), 'hoy'],
  dia: [(c, d) => dayView(c, isISO(d) && d <= today() ? d : today()), 'calendario'],
  rutinas: [routinesView, 'rutinas'],
  rutina: [routineView, 'rutinas', true], // true: formulario, no se redibuja solo
  calendario: [calendarView, 'calendario'],
  progreso: [progressView, 'progreso'],
  ajustes: [settingsView, 'ajustes', true],
};
const route = () => { const [, name, arg] = location.hash.split('/'); return [ROUTES[name] || ROUTES.hoy, arg]; };
const go = (hash) => { location.hash = hash; };

function render() {
  waiting = false;
  nav.hidden = !user;
  if (!user) { status.textContent = ''; main.replaceChildren(loginView()); return; }
  const [[view, tab], arg] = route();
  shownDay = today();
  main.replaceChildren(view({ store, unit: store.get('prefs', 'main')?.unit || 'kg', email: user.email, rerender: render, go, logout, width: main.clientWidth - 32 }, arg));
  for (const a of nav.children) a.toggleAttribute('aria-current', a.getAttribute('href') === `#/${tab}`);
}
// Redibuja por cambios externos sin interrumpir a quien está escribiendo.
function refresh() {
  if (!user || route()[0][2]) return;
  if (document.querySelector('dialog') || main.contains(document.activeElement) && /INPUT|SELECT/.test(document.activeElement.tagName)) waiting = true;
  else render();
}
main.addEventListener('focusout', () => setTimeout(() => { if (waiting) refresh(); }, 300));

const STATUS = { ok: 'Guardado', pending: 'Guardando…', offline: 'Sin conexión: guardado en el móvil', error: 'Guardado en el móvil, falta subir', local: 'Modo prueba: solo en este dispositivo' };
const setStatus = (k) => { status.textContent = STATUS[k]; };

function enter(next) {
  if (user?.id === next.id) return;
  sync?.stop();
  user = next;
  store = new Store(user.id);
  store.onError = () => toast('No queda espacio en el móvil para guardar. Libera espacio y repite el último cambio.');
  if (client) {
    localStorage.setItem(USER, JSON.stringify(user));
    sync = new Sync(client, store, { onStatus: setStatus, onRemote: refresh });
    store.onChange = () => sync.schedule();
    setStatus(store.dirty.size ? 'pending' : 'ok');
  } else setStatus('local');
  render();
}
function leave() {
  sync?.stop();
  sync = store = user = null;
  localStorage.removeItem(USER);
  history.replaceState(null, '', '#/hoy');
  render();
}
async function logout() {
  const mine = store;
  await sync.run();
  if (mine.dirty.size && !(await ask('Hay cambios sin subir', 'Si cierras sesión ahora, se perderán. Conéctate a internet y espera a ver «Guardado».', 'Cerrar y perderlos'))) return;
  mine.clear();
  leave();
  await client.auth.signOut({ scope: 'local' }).catch(() => {});
  // Sin señal, signOut puede fallar y dejar la sesión guardada en el móvil.
  if (!user) Object.keys(localStorage).filter((k) => /^sb-.*-auth-token/.test(k)).forEach((k) => localStorage.removeItem(k));
}

addEventListener('hashchange', () => { render(); scrollTo(0, 0); });
addEventListener('online', () => sync?.run());
addEventListener('offline', () => sync && setStatus('offline'));
addEventListener('storage', (e) => { if (store && e.key === store.key) { store.reload(); refresh(); } });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (store?.dirty.size) sync?.run(); return; }
  sync?.run();
  if (shownDay !== today()) refresh();
});
let lastWidth = innerWidth;
addEventListener('resize', () => { if (innerWidth !== lastWidth) { lastWidth = innerWidth; refresh(); } });

if (client) {
  if (/[#&]error/.test(location.hash)) { toast('Ese enlace ha caducado. Pide uno nuevo.'); history.replaceState(null, '', location.pathname); }
  // Abre al instante con la última persona, también sin conexión; la sesión se comprueba después.
  let known = null;
  try { known = JSON.parse(localStorage.getItem(USER)); } catch { /* se pedirá entrar */ }
  if (known?.id) enter(known); else if (!/access_token=/.test(location.hash)) render();
  client.auth.onAuthStateChange((event, session) => {
    // Fuera del callback: supabase-js bloquea sus propias llamadas mientras se ejecuta.
    setTimeout(() => {
      if (session?.user) {
        enter({ id: session.user.id, email: session.user.email });
        if (event !== 'TOKEN_REFRESHED') sync.run();
        if (event === 'PASSWORD_RECOVERY') { const d = dialog('Elige una contraseña nueva', passwordForm(() => d.close())); }
      } else if (event === 'SIGNED_OUT' && user) { leave(); toast('Tu sesión ha terminado. Entra de nuevo.'); }
      else if (!user && event === 'INITIAL_SESSION') render();
    });
  });
  client.auth.getSession().then(({ data, error }) => { if (!data.session && !error && user) leave(); }).catch(() => {});
} else enter({ id: 'prueba', email: null });

if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch((e) => console.warn(e));
