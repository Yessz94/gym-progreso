import { h } from '../ui.js';
import * as L from '../logic.js';
import { SHORT } from '../exercises.js';
import { lineChart, weekBars } from '../charts.js';

const RANGES = [[30, '1 mes'], [90, '3 meses'], [365, '1 año'], [0, 'Todo']];
const state = { exercise: null, days: 90 };

const table = (title, heads, rows) => h('details', {}, h('summary', {}, title),
  h('table', {}, h('thead', {}, h('tr', {}, heads.map((t) => h('th', { scope: 'col' }, t)))),
    h('tbody', {}, rows.map((r) => h('tr', {}, r.map((c) => h('td', {}, c)))))));

export function progressView({ store, unit, rerender, width }) {
  const ws = store.workouts(), dates = L.attendedDates(ws), now = L.today(), exs = L.trainedExercises(ws);
  const streak = L.weekStreak(dates, now), month = dates.filter((d) => d.startsWith(now.slice(0, 7))).length;
  const tile = (v, t) => h('div', { class: 'tile' }, h('strong', {}, String(v)), h('span', {}, t));
  const inner = Math.max(240, width - 32), weeks = L.weeklyAttendance(dates, now);
  const val = (v, metric) => (metric === 'kg' ? L.fromKg(v, unit) : v);

  let exercise = null;
  if (exs.length) {
    const ex = exs.find((e) => e.id === state.exercise) || exs[0];
    const { metric, points } = L.exerciseSeries(ws, ex.id), word = metric === 'kg' ? unit : SHORT[ex.measure || 'reps'];
    const shown = points.filter((p) => !state.days || p.date >= L.addDays(now, -state.days))
      .map((p) => ({ date: p.date, value: val(p.value, metric), note: metric === 'kg' ? `${p.reps} reps` : '' }));
    const diff = shown.length > 1 ? shown.at(-1).value - shown[0].value : 0;
    const title = metric === 'kg' ? 'Mejor peso de cada día' : 'Mejor serie de cada día';
    exercise = [
      h('div', { class: 'filters' },
        h('select', { 'aria-label': 'Ejercicio', onchange: (e) => { state.exercise = e.target.value; rerender(); } },
          exs.map((e) => h('option', { value: e.id, selected: e.id === ex.id }, e.name))),
        h('select', { 'aria-label': 'Periodo', onchange: (e) => { state.days = Number(e.target.value); rerender(); } },
          RANGES.map(([d, t]) => h('option', { value: d, selected: d === state.days }, t)))),
      h('section', { class: 'card' }, h('h2', {}, title),
        h('p', { class: 'muted' }, shown.length > 1 ? `${diff > 0 ? '+' : diff < 0 ? '−' : ''}${L.fmtNum(Math.abs(diff))} ${word} desde el ${L.fmtDate(shown[0].date)}` : shown.length ? 'Regístralo otro día para ver la evolución.' : 'Sin registros en este periodo. Prueba uno más largo.'),
        shown.length > 0 && lineChart(shown, inner, { label: `${ex.name}: ${title.toLowerCase()}`, unit: word }),
        shown.length > 0 && table('Ver datos', ['Día', word, ...(metric === 'kg' ? ['Reps'] : [])], [...shown].reverse().map((p) => [L.fmtDate(p.date, { day: 'numeric', month: 'short', year: 'numeric' }), L.fmtNum(p.value), ...(metric === 'kg' ? [p.note.replace(' reps', '')] : [])])))];
  }
  return h('div', {}, h('h1', {}, 'Progreso'),
    h('div', { class: 'tiles' }, tile(month, 'días este mes'), tile(streak, streak === 1 ? 'semana seguida' : 'semanas seguidas'), tile(dates.length, 'días en total')),
    exercise || h('p', { class: 'empty' }, 'Registra series en Hoy y aquí verás cómo suben tus pesos.'),
    h('section', { class: 'card' }, h('h2', {}, 'Días de gym por semana'), h('p', { class: 'muted' }, 'Últimas 12 semanas'), weekBars(weeks, inner),
      table('Ver datos', ['Semana del', 'Días'], [...weeks].reverse().map((w) => [L.fmtDate(w.start), String(w.count)]))),
    exs.length > 0 && h('section', { class: 'card' }, h('h2', {}, 'Tus récords'), h('ul', { class: 'records' }, L.records(ws).map((r) => h('li', {},
      h('span', {}, r.name, h('small', {}, L.fmtDate(r.date, { day: 'numeric', month: 'short', year: 'numeric' }))),
      h('strong', {}, r.metric === 'kg' ? `${L.fmtNum(val(r.value, 'kg'))} ${unit} × ${r.reps}` : `${L.fmtNum(r.value)} ${SHORT[r.measure || 'reps']}`))))));
}
