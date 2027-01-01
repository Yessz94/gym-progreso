// Ayudas de interfaz. Todo el texto entra como texto, nunca como HTML.
function build(el, props, children) {
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'value') el.value = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...children.flat(Infinity).filter((c) => c != null && c !== false));
  return el;
}
export const h = (tag, props, ...c) => build(document.createElement(tag), props, c);
export const s = (tag, props, ...c) => build(document.createElementNS('http://www.w3.org/2000/svg', tag), props, c);

let toastTimer;
export function toast(text) {
  const t = document.getElementById('toast');
  t.textContent = text;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 4000);
}

export function dialog(title, ...content) {
  const d = h('dialog', { 'aria-label': title },
    h('div', { class: 'dialog-head' }, h('h2', {}, title),
      h('button', { type: 'button', class: 'icon', 'aria-label': 'Cerrar', onclick: () => d.close() }, '✕')),
    ...content);
  d.addEventListener('close', () => d.remove());
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  document.body.append(d);
  d.showModal();
  return d;
}

export function ask(title, text, action) {
  return new Promise((resolve) => {
    let ok = false;
    const d = dialog(title, h('p', {}, text), h('div', { class: 'row' },
      h('button', { type: 'button', class: 'btn danger', onclick: () => { ok = true; d.close(); } }, action),
      h('button', { type: 'button', class: 'btn', onclick: () => d.close() }, 'Cancelar')));
    d.addEventListener('close', () => resolve(ok));
  });
}
