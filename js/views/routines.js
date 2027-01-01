import { h, ask, toast } from '../ui.js';
import { parseNum } from '../logic.js';
import { SHORT } from '../exercises.js';
import { pickExercise } from '../picker.js';

const DAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

export function routinesView({ store }) {
  const all = store.list('routine').sort((a, b) => Math.min(8, ...a.days) - Math.min(8, ...b.days) || a.name.localeCompare(b.name, 'es'));
  return h('div', {}, h('h1', {}, 'Rutinas'),
    all.map((r) => h('a', { class: 'card tap', href: `#/rutina/${r.id}` }, h('h2', {}, r.name),
      h('p', { class: 'muted' }, r.days.length ? r.days.map((d) => DAYS[d - 1]).join(', ') : 'Sin día fijo'),
      h('p', {}, r.items.map((x) => x.name).join(', ')))),
    !all.length && h('p', { class: 'empty' }, 'Prepara los ejercicios de cada día, por ejemplo «Pecho» los lunes. Ese día te saldrán en Hoy, listos para empezar.'),
    h('a', { class: 'btn primary', href: '#/rutina/nueva' }, '＋ Nueva rutina'));
}

export function routineView({ store, go }, id) {
  const isNew = id === 'nueva', saved = isNew ? { name: '', days: [], items: [] } : store.get('routine', id);
  if (!saved) return h('div', {}, h('h1', {}, 'Rutina'), h('p', { class: 'empty' }, 'Esta rutina ya no existe.'), h('a', { class: 'btn', href: '#/rutinas' }, 'Ver rutinas'));
  const items = saved.items, name = h('input', { id: 'r-name', maxlength: 60, required: true, placeholder: 'Pecho', value: saved.name });
  const days = DAYS.map((d, i) => h('input', { type: 'checkbox', checked: saved.days.includes(i + 1), 'aria-label': d }));
  const list = h('div', {});
  const num = (it, key, label) => {
    const input = h('input', { inputmode: 'numeric', value: String(it[key]), 'aria-label': `${it.name}, ${label}`, onchange: () => {
      const v = parseNum(input.value, { max: key === 'sets' ? 20 : 999, integer: true });
      if (v > 0) it[key] = v; else { input.value = it[key]; toast('Escribe un número entero mayor que cero.'); }
    } });
    return h('label', { class: 'field' }, input, h('span', {}, label));
  };
  function draw() {
    list.replaceChildren(...items.map((it, i) => h('div', { class: 'card item' },
      h('div', { class: 'card-head' }, h('h2', {}, it.name),
        h('button', { type: 'button', class: 'icon', disabled: i === 0, 'aria-label': `Subir ${it.name}`, onclick: () => { items.splice(i - 1, 0, ...items.splice(i, 1)); draw(); } }, '↑'),
        h('button', { type: 'button', class: 'icon', 'aria-label': `Quitar ${it.name}`, onclick: () => { items.splice(i, 1); draw(); } }, '✕')),
      h('div', { class: 'set' }, num(it, 'sets', 'series'), num(it, 'reps', SHORT[it.measure || 'reps'])))));
  }
  draw();
  return h('form', { onsubmit: (e) => {
    e.preventDefault();
    if (!name.value.trim()) return toast('Ponle un nombre a la rutina.');
    if (!items.length) return toast('Añade al menos un ejercicio.');
    store.put('routine', isNew ? crypto.randomUUID() : id, { name: name.value.trim(), days: days.flatMap((d, i) => (d.checked ? [i + 1] : [])), items });
    toast('Rutina guardada'); go('#/rutinas');
  } },
    h('h1', {}, isNew ? 'Nueva rutina' : 'Editar rutina'),
    h('label', { for: 'r-name' }, 'Nombre'), name,
    h('fieldset', { class: 'days' }, h('legend', {}, 'Días'), DAYS.map((d, i) => h('label', {}, days[i], h('span', {}, 'LMXJVSD'[i])))),
    list,
    h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn', onclick: () => pickExercise(store, (ex) => {
      if (items.some((x) => x.id === ex.id)) return toast(`${ex.name} ya está en la rutina.`);
      items.push({ ...ex, sets: ex.measure === 'min' ? 1 : 3, reps: { reps: 10, min: 20, seg: 30 }[ex.measure] }); draw();
    }) }, '＋ Añadir ejercicio')),
    h('div', { class: 'row end' }, h('button', { class: 'btn primary' }, 'Guardar rutina'), h('a', { class: 'btn', href: '#/rutinas' }, 'Cancelar'),
      !isNew && h('button', { type: 'button', class: 'btn danger', onclick: async () => {
        if (await ask('¿Borrar esta rutina?', 'Tus entrenamientos registrados se conservan.', 'Borrar')) { store.remove('routine', id); go('#/rutinas'); }
      } }, 'Borrar')));
}
