import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../js/logic.js';

const w = (date, kg, reps, extra = {}) => ({ date, entries: [{ exerciseId: 'a', name: 'A', sets: [{ kg, reps }] }], ...extra });

test('fechas: semana empieza en lunes y cruza el año', () => {
  assert.equal(L.weekStart('2027-01-01'), '2026-12-28');
  assert.equal(L.weekday('2027-01-03'), 7);
  assert.equal(L.addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(L.isISO('2027-02-30'), false);
});
test('números: coma, punto, vacío e inválidos', () => {
  assert.equal(L.parseNum('22,5'), 22.5);
  assert.equal(L.parseNum('22.5'), 22.5);
  assert.equal(L.parseNum(' '), null);
  for (const bad of ['abc', '-5', '1e3', '1,2,3']) assert.equal(L.parseNum(bad), undefined);
  assert.equal(L.parseNum('8,5', { integer: true }), undefined);
});
test('libras vuelven exactas', () => {
  for (const lb of [2.5, 45, 135, 137.5, 225]) assert.equal(L.fromKg(L.toKg(lb, 'lb'), 'lb'), lb);
});
test('asistencia: marcada o con series; filas vacías no cuentan', () => {
  assert.equal(L.attended(w('2027-01-01', 50, null)), false);
  assert.equal(L.attended(w('2027-01-01', 50, 8)), true);
  assert.equal(L.attended({ attended: true }), true);
});
test('última vez solo mira días anteriores', () => {
  const ws = [w('2026-12-01', 50, 8), w('2026-12-20', 60, 8), w('2027-01-01', 70, 8)];
  assert.equal(L.lastPerformance(ws, 'a', '2027-01-01').date, '2026-12-20');
  assert.equal(L.lastPerformance(ws, 'a', '2026-12-01'), null);
});
test('progreso: por peso, o por repeticiones si no hay peso', () => {
  assert.deepEqual(L.exerciseSeries([w('2026-12-20', 60, 8), w('2026-12-01', 50, 9)], 'a'),
    { metric: 'kg', points: [{ date: '2026-12-01', value: 50, reps: 9 }, { date: '2026-12-20', value: 60, reps: 8 }] });
  assert.equal(L.exerciseSeries([w('2026-12-01', null, 12)], 'a').metric, 'reps');
});
test('récord: a igual peso, más repeticiones', () => {
  const [r] = L.records([w('2026-12-01', 60, 8), w('2026-12-05', 60, 10), w('2026-12-09', 55, 12)]);
  assert.equal(r.date, '2026-12-05');
});
test('semanas y racha', () => {
  const dates = ['2026-12-15', '2026-12-22', '2026-12-23'];
  assert.deepEqual(L.weeklyAttendance(dates, '2027-01-01', 3).map((x) => x.count), [1, 2, 0]);
  assert.equal(L.weekStreak(dates, '2027-01-01'), 2);
  assert.equal(L.weekStreak(dates, '2027-01-08'), 0);
});
