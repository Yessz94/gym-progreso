import { h } from '../ui.js';
import * as L from '../logic.js';

export function calendarView({ store }, month) {
  const now = L.today(), ym = /^\d{4}-(0[1-9]|1[0-2])$/.test(month || '') ? month : now.slice(0, 7), first = `${ym}-01`;
  const dates = new Set(L.attendedDates(store.workouts()));
  const count = [...dates].filter((d) => d.startsWith(ym)).length;
  const prev = L.addDays(first, -1).slice(0, 7), next = L.addDays(first, 32).slice(0, 7);
  const cells = [];
  for (let d = first; d.startsWith(ym); d = L.addDays(d, 1)) cells.push(d);
  return h('div', {}, h('h1', {}, 'Calendario'),
    h('div', { class: 'month' }, h('a', { class: 'icon', href: `#/calendario/${prev}`, 'aria-label': 'Mes anterior' }, '‹'),
      h('h2', {}, L.fmtDate(first, { month: 'long', year: 'numeric' })),
      h('a', { class: 'icon', href: `#/calendario/${next}`, 'aria-label': 'Mes siguiente' }, '›')),
    h('div', { class: 'grid7 heads', 'aria-hidden': 'true' }, [...'LMXJVSD'].map((d) => h('span', {}, d))),
    h('div', { class: 'grid7' }, Array.from({ length: L.weekday(first) - 1 }, () => h('span', {})),
      cells.map((d) => h(d > now ? 'span' : 'a', { href: d > now ? null : d === now ? '#/hoy' : `#/dia/${d}`, class: `cell${dates.has(d) ? ' went' : ''}${d === now ? ' now' : ''}`,
        'aria-label': d > now ? null : `${L.fmtDate(d, { day: 'numeric', month: 'long' })}${dates.has(d) ? ', asististe' : ''}` }, String(Number(d.slice(8)))))),
    h('p', { class: 'total' }, h('strong', {}, String(count)), count === 1 ? ' día de gym este mes' : ' días de gym este mes'),
    h('p', { class: 'muted' }, 'Toca un día para ver lo que hiciste o corregirlo.'));
}
