import { h } from '../ui.js';
import { passwordForm } from '../auth.js';

let installEvent = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvent = e; });

export function settingsView({ store, unit, email, rerender, logout }) {
  const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const ios = /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return h('div', {}, h('h1', {}, 'Ajustes'),
    h('section', { class: 'card' }, h('h2', {}, 'Unidad de peso'), h('div', { class: 'seg' }, [['kg', 'Kilos'], ['lb', 'Libras']].map(([v, t]) =>
      h('button', { type: 'button', 'aria-pressed': String(unit === v), onclick: () => { store.put('prefs', 'main', { unit: v }); rerender(); } }, t)))),
    !installed && h('section', { class: 'card' }, h('h2', {}, 'Instalar en el móvil'),
      installEvent ? h('button', { type: 'button', class: 'btn primary', onclick: async () => { await installEvent.prompt(); installEvent = null; rerender(); } }, 'Instalar app')
        : h('p', {}, ios ? 'En Safari, toca Compartir y luego «Añadir a pantalla de inicio».' : 'Abre el menú del navegador y toca «Instalar app» o «Añadir a pantalla de inicio».')),
    email && h('section', { class: 'card' }, h('h2', {}, 'Tu cuenta'), h('p', { class: 'muted' }, email),
      h('details', {}, h('summary', {}, 'Cambiar contraseña'), passwordForm()),
      h('button', { type: 'button', class: 'btn', onclick: logout }, 'Cerrar sesión')));
}
