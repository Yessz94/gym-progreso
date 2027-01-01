// Selector de ejercicios: buscar, elegir o crear uno propio.
import { h, dialog, ask } from './ui.js';
import { BUILTIN, GROUPS, MEASURES } from './exercises.js';

const plain = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function pickExercise(store, onPick) {
  const search = h('input', { type: 'search', placeholder: 'Buscar ejercicio', 'aria-label': 'Buscar ejercicio', oninput: () => draw() });
  const list = h('div', { class: 'picker' });
  const choose = ({ id, name, measure }) => { d.close(); onPick({ id, name, measure: measure || 'reps' }); };

  function draw() {
    const q = plain(search.value.trim());
    const mine = store.list('exercise').map((e) => ({ ...e, mine: true }));
    const all = [...mine, ...BUILTIN].filter((e) => plain(e.name).includes(q));
    list.replaceChildren(...GROUPS.concat('Otros').map((g) => {
      const items = all.filter((e) => e.group === g);
      return items.length ? h('section', {}, h('h3', {}, g), items.map((e) => h('div', { class: 'pick' },
        h('button', { type: 'button', onclick: () => choose(e) }, e.name),
        e.mine && h('button', { type: 'button', class: 'icon', 'aria-label': `Borrar ${e.name}`, onclick: async () => {
          if (await ask(`¿Borrar ${e.name}?`, 'Dejará de salir en esta lista. Lo que ya registraste se conserva.', 'Borrar')) { store.remove('exercise', e.id); draw(); }
        } }, '✕')))) : null;
    }).filter(Boolean));
    if (!all.length) list.append(h('p', { class: 'muted' }, 'No está en la lista. Puedes crearlo aquí abajo.'));
  }

  const name = h('input', { required: true, maxlength: 60, id: 'nx-name' });
  const group = h('select', { id: 'nx-group' }, [...GROUPS, 'Otros'].map((g) => h('option', {}, g)));
  const measure = h('select', { id: 'nx-measure' }, Object.entries(MEASURES).map(([v, t]) => h('option', { value: v }, t)));
  const create = h('details', { ontoggle: () => { if (create.open && !name.value) name.value = search.value.trim(); } },
    h('summary', {}, 'Crear ejercicio propio'),
    h('form', { class: 'stack', onsubmit: (e) => {
      e.preventDefault();
      if (!name.value.trim()) return;
      const ex = { name: name.value.trim(), group: group.value, measure: measure.value };
      const id = crypto.randomUUID();
      store.put('exercise', id, ex);
      choose({ id, ...ex });
    } },
      h('label', { for: 'nx-name' }, 'Nombre'), name,
      h('label', { for: 'nx-group' }, 'Grupo'), group,
      h('label', { for: 'nx-measure' }, 'Se mide en'), measure,
      h('button', { class: 'btn primary' }, 'Crear y añadir')));
  const d = dialog('Añadir ejercicio', search, list, create);
  draw();
}
