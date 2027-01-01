// Hoy, o cualquier otro día abierto desde el calendario.
import { h, ask, toast } from '../ui.js';
import * as L from '../logic.js';
import { SHORT } from '../exercises.js';
import { pickExercise } from '../picker.js';

const DAYS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

export function dayView({ store, unit, rerender }, date) {
  const now = L.today(), isToday = date === now;
  const read = () => store.get('workout', date) || { attended: false, entries: [] };
  const update = (fn) => {
    const w = read(); fn(w);
    if (!w.attended && !w.entries.length) store.remove('workout', date); else store.put('workout', date, w);
  };
  const before = store.workouts();

  const strip = h('div', { class: 'strip' });
  const attend = h('button', { type: 'button', class: 'attend', onclick: () => {
    const w = read();
    if (L.hasSets(w)) return toast('Este día cuenta porque tiene series registradas.');
    update((x) => { x.attended = !x.attended; });
    head();
  } });
  function head() {
    const on = L.attended(read()), start = L.weekStart(date), dates = new Set(L.attendedDates(store.workouts()));
    attend.setAttribute('aria-pressed', on);
    attend.replaceChildren(h('span', { class: 'check', 'aria-hidden': 'true' }, on ? '✓' : ''), on ? 'Asististe' : isToday ? 'Marcar asistencia de hoy' : 'Marcar asistencia');
    strip.replaceChildren(...DAYS.map((d, i) => {
      const iso = L.addDays(start, i), went = dates.has(iso);
      return h('a', { href: iso > now ? null : iso === now ? '#/hoy' : `#/dia/${iso}`, class: `${went ? 'went ' : ''}${iso === date ? 'sel' : ''}`,
        'aria-label': `${L.fmtDate(iso, { weekday: 'long', day: 'numeric', month: 'long' })}${went ? ', asististe' : ''}`, 'aria-current': iso === date ? 'date' : null },
      h('small', {}, d), h('b', {}, String(L.parseISO(iso).getDate())));
    }));
  }

  function setRow(entryIndex, setIndex, hint) {
    const entry = read().entries[entryIndex], timed = (entry.measure || 'reps') !== 'reps';
    const at = (w) => w.entries[entryIndex]?.sets[setIndex];
    const field = (key, label, opts) => {
      const show = (v) => L.fmtNum(key === 'kg' ? L.fromKg(v, unit) : v);
      const input = h('input', { inputmode: opts.integer ? 'numeric' : 'decimal', autocomplete: 'off', value: show(at(read())?.[key]),
        placeholder: hint?.[key] ? show(hint[key]) : '–', 'aria-label': `${entry.name}, serie ${setIndex + 1}, ${label}`,
        onfocus: () => input.select(),
        oninput: () => {
          const v = L.parseNum(input.value, opts);
          input.toggleAttribute('aria-invalid', v === undefined);
          if (v === undefined) return;
          update((w) => { const x = at(w); if (x) x[key] = key === 'kg' ? L.toKg(v, unit) : v; });
          button(); head();
        },
        onchange: () => { if (input.hasAttribute('aria-invalid')) toast('Escribe solo números, por ejemplo 22,5. Ese dato no se ha guardado.'); } });
      return h('label', { class: 'field' }, input, h('span', {}, label));
    };
    const act = h('button', { type: 'button', class: 'icon' });
    let canCopy;
    function button() {
      const x = at(read());
      canCopy = Boolean(hint && x && x.reps == null && x.kg == null);
      act.textContent = canCopy ? '✓' : '✕';
      act.classList.toggle('copy', canCopy);
      act.setAttribute('aria-label', canCopy ? `Repetir la última vez en la serie ${setIndex + 1}` : `Borrar serie ${setIndex + 1}`);
    }
    act.addEventListener('click', () => {
      update((w) => { const e = w.entries[entryIndex]; if (!e) return; if (canCopy) e.sets[setIndex] = { kg: hint.kg, reps: hint.reps }; else e.sets.splice(setIndex, 1); });
      rerender();
    });
    button();
    return h('div', { class: 'set' }, h('span', { class: 'n' }, String(setIndex + 1)),
      !timed && field('kg', unit, { max: 2000 }),
      field('reps', SHORT[entry.measure || 'reps'], { integer: !timed }), act);
  }

  function card(entry, i) {
    const last = L.lastPerformance(before, entry.exerciseId, date), word = SHORT[entry.measure || 'reps'];
    const say = (x) => (x.kg ? `${L.fmtNum(L.fromKg(x.kg, unit))} ${unit} × ${L.fmtNum(x.reps)}` : `${L.fmtNum(x.reps)} ${word}`);
    return h('section', { class: 'card' },
      h('div', { class: 'card-head' }, h('h2', {}, entry.name),
        h('button', { type: 'button', class: 'icon', 'aria-label': `Quitar ${entry.name}`, onclick: async () => {
          if (L.validSets(entry).length && !(await ask(`¿Quitar ${entry.name}?`, 'Se borrarán las series de este día.', 'Quitar'))) return;
          update((w) => { w.entries.splice(i, 1); }); rerender();
        } }, '✕')),
      h('p', { class: 'muted' }, entry.target ? `Objetivo: ${entry.target}. ` : '',
        last ? `Última vez (${L.fmtDate(last.date)}): ${last.sets.map(say).join(', ')}` : 'Primera vez que lo registras.'),
      entry.sets.map((_, j) => setRow(i, j, last && (last.sets[j] || last.sets.at(-1)))),
      h('button', { type: 'button', class: 'link', onclick: () => {
        update((w) => { const e = w.entries[i], prev = e?.sets.at(-1); e?.sets.push({ kg: prev?.kg ?? null, reps: null }); }); rerender();
      } }, '＋ Añadir serie'));
  }

  const add = (w, ex, sets, target) => {
    if (w.entries.some((e) => e.exerciseId === ex.id)) return false;
    w.entries.push({ exerciseId: ex.id, name: ex.name, measure: ex.measure || 'reps', target: target || null, sets: Array.from({ length: sets }, () => ({ kg: null, reps: null })) });
    return true;
  };
  const load = (r) => {
    update((w) => r.items.forEach((it) => add(w, it, it.sets, `${it.sets} × ${it.reps} ${SHORT[it.measure || 'reps']}`)));
    rerender();
  };
  const routines = store.list('routine').sort((a, b) => a.name.localeCompare(b.name, 'es'));
  const loaded = (r) => r.items.every((it) => read().entries.some((e) => e.exerciseId === it.id));
  const due = routines.filter((r) => r.days.includes(L.weekday(date)) && r.items.length && !loaded(r));
  const others = routines.filter((r) => !due.includes(r) && r.items.length && !loaded(r));
  const entries = read().entries;
  head();

  return h('div', {},
    h('h1', {}, isToday ? 'Hoy' : L.fmtDate(date, { weekday: 'long', day: 'numeric', month: 'long' })),
    strip, attend,
    due.map((r) => h('section', { class: 'card due' }, h('div', {}, h('p', { class: 'muted' }, 'Toca'), h('h2', {}, r.name), h('p', { class: 'muted' }, r.items.map((x) => x.name).join(', '))),
      h('button', { type: 'button', class: 'btn primary', onclick: () => load(r) }, 'Empezar'))),
    entries.map(card),
    !entries.length && !due.length && h('p', { class: 'empty' }, 'Añade el primer ejercicio y anota tus series. La próxima vez verás aquí lo que levantaste.'),
    h('div', { class: 'row' },
      h('button', { type: 'button', class: 'btn', onclick: () => pickExercise(store, (ex) => {
        let ok; update((w) => { ok = add(w, ex, 1); });
        if (!ok) toast(`${ex.name} ya está en este día.`); rerender();
      }) }, '＋ Añadir ejercicio'),
      others.length > 0 && h('select', { class: 'btn', 'aria-label': 'Usar otra rutina', onchange: (e) => load(others.find((r) => r.id === e.target.value)) },
        h('option', { value: '' }, 'Usar otra rutina'), others.map((r) => h('option', { value: r.id }, r.name)))));
}
