// Gráficos SVG de una sola serie, con detalle al tocar o con el teclado.
import { h, s } from './ui.js';
import { parseISO, fmtDate, fmtNum } from './logic.js';

const H = 210, TOP = 22, BOTTOM = 26, LEFT = 38, RIGHT = 16;

export function niceTicks(min, max, n = 4) {
  if (min === max) { const p = min ? Math.abs(min) * 0.1 : 1; min = Math.max(0, min - p); max += p; }
  const raw = (max - min) / n, mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((x) => x * mag).find((x) => x >= raw);
  const out = [];
  for (let v = Math.floor(min / step) * step; ; v += step) { out.push(Math.round(v * 1000) / 1000); if (v >= max - 1e-9) return out; }
}

function frame(width, ticks, label) {
  const y = (v) => TOP + (H - TOP - BOTTOM) * (1 - (v - ticks[0]) / (ticks.at(-1) - ticks[0]));
  const svg = s('svg', { viewBox: `0 0 ${width} ${H}`, width, height: H, role: 'img', 'aria-label': label },
    ticks.map((t) => [s('line', { class: 'grid', x1: LEFT, x2: width - RIGHT, y1: y(t), y2: y(t) }),
      s('text', { class: 'tick', x: LEFT - 8, y: y(t) + 4, 'text-anchor': 'end' }, fmtNum(t))]));
  return { svg, y };
}

function tooltip(box, width) {
  const tip = h('div', { class: 'tip', hidden: true });
  box.append(tip);
  return {
    show(x, y, value, label) {
      tip.replaceChildren(h('strong', {}, value), h('span', {}, label));
      tip.hidden = false;
      const half = tip.offsetWidth / 2;
      tip.style.left = `${Math.min(width - half, Math.max(half, x))}px`;
      tip.style.top = `${Math.max(0, y - tip.offsetHeight - 12)}px`;
    },
    hide() { tip.hidden = true; },
  };
}

export function lineChart(points, width, { label, unit }) {
  const ticks = niceTicks(Math.min(...points.map((p) => p.value)), Math.max(...points.map((p) => p.value)));
  const { svg, y } = frame(width, ticks, label);
  const t = points.map((p) => +parseISO(p.date));
  const span = t.at(-1) - t[0];
  const x = (i) => (span ? LEFT + 8 + ((t[i] - t[0]) / span) * (width - LEFT - RIGHT - 16) : (LEFT + width - RIGHT) / 2);
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p.value)}`).join('');
  const last = points.length - 1;
  const cross = s('line', { class: 'cross', y1: TOP, y2: H - BOTTOM, visibility: 'hidden' });
  const dot = s('circle', { class: 'dot', r: 5, visibility: 'hidden' });
  if (last) svg.append(s('path', { class: 'area', d: `${d}L${x(last)},${H - BOTTOM}L${x(0)},${H - BOTTOM}Z` }), s('path', { class: 'line', d }));
  // Si el último valor baja, la etiqueta va debajo para no tapar la línea.
  const lastY = y(points[last].value), falls = last && points[last - 1].value > points[last].value;
  const labelY = falls && lastY + 22 < H - BOTTOM ? lastY + 22 : lastY - 10;
  svg.append(cross,
    s('circle', { class: 'dot', r: 5, cx: x(last), cy: y(points[last].value) }), dot,
    s('text', { class: 'value', x: Math.min(x(last) + 6, width - 4), y: labelY, 'text-anchor': last ? 'end' : 'middle' }, `${fmtNum(points[last].value)} ${unit}`),
    last ? s('text', { class: 'tick', x: x(0), y: H - 6 }, fmtDate(points[0].date)) : null,
    s('text', { class: 'tick', x: x(last), y: H - 6, 'text-anchor': last ? 'end' : 'middle' }, fmtDate(points[last].date)));
  const box = h('div', { class: 'chart', tabindex: 0, 'aria-label': `${label}. Usa las flechas para recorrerlo.` }, svg);
  const tip = tooltip(box, width);
  let at = last;
  const show = (i) => {
    at = i;
    cross.setAttribute('x1', x(i)); cross.setAttribute('x2', x(i));
    dot.setAttribute('cx', x(i)); dot.setAttribute('cy', y(points[i].value));
    cross.setAttribute('visibility', 'visible'); dot.setAttribute('visibility', 'visible');
    tip.show(x(i), y(points[i].value), `${fmtNum(points[i].value)} ${unit}`, `${fmtDate(points[i].date, { day: 'numeric', month: 'short', year: 'numeric' })}${points[i].note ? ` · ${points[i].note}` : ''}`);
  };
  const hide = () => { tip.hide(); cross.setAttribute('visibility', 'hidden'); dot.setAttribute('visibility', 'hidden'); };
  const nearest = (e) => {
    const px = e.clientX - svg.getBoundingClientRect().left;
    show(points.reduce((b, _, i) => (Math.abs(x(i) - px) < Math.abs(x(b) - px) ? i : b), 0));
  };
  box.addEventListener('pointermove', nearest);
  box.addEventListener('pointerdown', nearest);
  box.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') hide(); });
  box.addEventListener('focus', () => show(at));
  box.addEventListener('blur', hide);
  box.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (step) { e.preventDefault(); show(Math.min(last, Math.max(0, at + step))); }
  });
  return box;
}

export function weekBars(weeks, width) {
  const { svg, y } = frame(width, [0, 1, 2, 3, 4, 5, 6, 7].filter((v) => v % 7 === 0 || v === 3 || v === 5), 'Días de gym por semana');
  const box = h('div', { class: 'chart' }, svg);
  const tip = tooltip(box, width);
  const band = (width - LEFT - RIGHT) / weeks.length, bw = Math.min(24, band - 4);
  weeks.forEach((w, i) => {
    const cx = LEFT + band * (i + 0.5), top = y(w.count), base = H - BOTTOM, l = cx - bw / 2, r = cx + bw / 2;
    const text = w.count === 1 ? '1 día' : `${w.count} días`, when = `Semana del ${fmtDate(w.start)}`;
    const show = () => tip.show(cx, top, text, when);
    svg.append(s('g', { class: 'bar', tabindex: 0, role: 'img', 'aria-label': `${when}: ${text}`, onpointerenter: show, onpointerdown: show, onfocus: show, onpointerleave: tip.hide, onblur: tip.hide },
      s('rect', { x: cx - band / 2, y: TOP, width: band, height: base - TOP, fill: 'transparent' }),
      w.count ? s('path', { class: 'fill', d: `M${l},${base}V${top + 4}Q${l},${top} ${l + 4},${top}H${r - 4}Q${r},${top} ${r},${top + 4}V${base}Z` }) : null,
      i === weeks.length - 1 && w.count ? s('text', { class: 'value', x: cx, y: top - 6, 'text-anchor': 'middle' }, String(w.count)) : null));
  });
  svg.append(s('text', { class: 'tick', x: LEFT, y: H - 6 }, fmtDate(weeks[0].start)),
    s('text', { class: 'tick', x: width - RIGHT, y: H - 6, 'text-anchor': 'end' }, 'esta semana'));
  return box;
}
