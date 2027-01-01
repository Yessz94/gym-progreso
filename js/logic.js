// Funciones puras: fechas, números y estadísticas.
const pad = (n) => String(n).padStart(2, '0');
export const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => toISO(new Date());
export const parseISO = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const isISO = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '') && toISO(parseISO(s)) === s;
export const addDays = (s, n) => { const d = parseISO(s); d.setDate(d.getDate() + n); return toISO(d); };
export const weekday = (s) => parseISO(s).getDay() || 7; // lunes = 1
export const weekStart = (s) => addDays(s, 1 - weekday(s));
export const fmtDate = (s, opts = { day: 'numeric', month: 'short' }) => parseISO(s).toLocaleDateString('es', opts);

const LB = 0.45359237;
const round2 = (n) => Math.round(n * 100) / 100;
export const toKg = (v, unit) => (v == null ? null : unit === 'lb' ? v * LB : v);
export const fromKg = (kg, unit) => (kg == null ? null : round2(unit === 'lb' ? kg / LB : kg));
export const fmtNum = (n) => (n == null ? '' : String(round2(n)).replace('.', ','));

// '' -> null (vacío), texto inválido -> undefined
export function parseNum(text, { max = 9999, integer = false } = {}) {
  const t = String(text).trim().replace(',', '.');
  if (t === '') return null;
  if (!/^(\d+\.?\d*|\.\d+)$/.test(t)) return undefined;
  const n = Number(t);
  if (n > max || (integer && !Number.isInteger(n))) return undefined;
  return n;
}

export const validSets = (entry) => entry.sets.filter((s) => s.reps > 0);
export const hasSets = (w) => (w?.entries || []).some((e) => validSets(e).length > 0);
export const attended = (w) => Boolean(w && (w.attended || hasSets(w)));
export const attendedDates = (workouts) => workouts.filter(attended).map((w) => w.date).sort();

const better = (a, b) => ((b.kg || 0) - (a.kg || 0) || b.reps - a.reps) > 0;
export const bestSet = (sets) => sets.reduce((best, s) => (!best || better(best, s) ? s : best), null);

const setsOf = (w, exerciseId) =>
  (w.entries || []).filter((e) => e.exerciseId === exerciseId).flatMap(validSets);

export function lastPerformance(workouts, exerciseId, before) {
  const w = workouts.filter((x) => x.date < before && setsOf(x, exerciseId).length)
    .sort((a, b) => (a.date < b.date ? 1 : -1))[0];
  return w ? { date: w.date, sets: setsOf(w, exerciseId) } : null;
}

// Mejor marca por día. Si el ejercicio nunca lleva peso, se miden las repeticiones (o el tiempo).
export function exerciseSeries(workouts, exerciseId) {
  const days = workouts.map((w) => ({ date: w.date, sets: setsOf(w, exerciseId) }))
    .filter((d) => d.sets.length).sort((a, b) => (a.date < b.date ? -1 : 1));
  const metric = days.some((d) => d.sets.some((s) => s.kg > 0)) ? 'kg' : 'reps';
  const points = days.map((d) => {
    const best = metric === 'kg' ? bestSet(d.sets) : d.sets.reduce((a, b) => (b.reps > a.reps ? b : a));
    return { date: d.date, value: best[metric] || 0, reps: best.reps };
  });
  return { metric, points };
}

export function trainedExercises(workouts) {
  const found = new Map();
  for (const w of [...workouts].sort((a, b) => (a.date < b.date ? -1 : 1)))
    for (const e of w.entries || [])
      if (validSets(e).length) found.set(e.exerciseId, { id: e.exerciseId, name: e.name, measure: e.measure });
  return [...found.values()].sort((a, b) => a.name.localeCompare(b.name, 'es'));
}

export function records(workouts) {
  return trainedExercises(workouts).map((ex) => {
    const { metric, points } = exerciseSeries(workouts, ex.id);
    const top = points.reduce((a, b) =>
      (b.value > a.value || (b.value === a.value && b.reps > a.reps) ? b : a));
    return { ...ex, metric, ...top };
  });
}

export function weeklyAttendance(dates, day, weeks = 12) {
  const first = addDays(weekStart(day), -7 * (weeks - 1));
  const out = Array.from({ length: weeks }, (_, i) => ({ start: addDays(first, 7 * i), count: 0 }));
  for (const d of dates) { const w = out.find((x) => x.start === weekStart(d)); if (w) w.count++; }
  return out;
}

// Semanas seguidas con al menos un día. La semana actual, si aún está vacía, no rompe la racha.
export function weekStreak(dates, day) {
  const weeks = new Set(dates.map(weekStart));
  let w = weekStart(day), n = 0;
  if (!weeks.has(w)) w = addDays(w, -7);
  while (weeks.has(w)) { n++; w = addDays(w, -7); }
  return n;
}
