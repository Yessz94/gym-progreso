import test from 'node:test';
import assert from 'node:assert/strict';
import { Store } from '../js/store.js';
import { Sync } from '../js/sync.js';

const memory = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }; };
// Servidor falso con la misma regla que schema.sql: gana el más reciente.
function server() {
  const db = new Map();
  const api = { db, fail: false, onUpsert: null, from: () => ({
    async upsert(rows) {
      if (api.fail) return { error: new Error('sin red') };
      for (const r of rows) { const k = `${r.kind}/${r.id}`, o = db.get(k); if (!o || Date.parse(r.updated_at) >= Date.parse(o.updated_at)) db.set(k, r); }
      api.onUpsert?.(); return { error: null };
    },
    select() { const q = { order: () => q, range: async (a, b) => ({ data: [...db.values()].slice(a, b + 1), error: null }) }; return q; },
  }) };
  return api;
}

test('persiste y separa a cada persona', () => {
  const m = memory();
  new Store('ana', m).put('workout', '2027-01-01', { attended: true });
  assert.equal(new Store('ana', m).workouts()[0].date, '2027-01-01');
  assert.equal(new Store('luis', m).workouts().length, 0);
});
test('sin red queda pendiente y se sube después', async () => {
  const api = server(), s = new Store('a', memory()), y = new Sync(api, s);
  s.put('workout', 'd', { attended: true });
  api.fail = true; assert.equal(await y.run(), false); assert.equal(s.dirty.size, 1);
  api.fail = false; assert.equal(await y.run(), true); assert.equal(api.db.size, 1);
});
test('un cambio hecho durante la subida no se pierde', async () => {
  const api = server(), s = new Store('a', memory()), y = new Sync(api, s);
  s.put('workout', 'd', { n: 1 });
  api.onUpsert = () => { api.onUpsert = null; s.put('workout', 'd', { n: 2 }); };
  await y.run();
  assert.equal(s.get('workout', 'd').n, 2); assert.equal(s.dirty.size, 1);
  await y.run(); assert.equal(api.db.get('workout/d').data.n, 2);
});
test('dos móviles convergen y el borrado se propaga', async () => {
  const api = server(), a = new Store('a', memory()), b = new Store('a', memory());
  const ya = new Sync(api, a), yb = new Sync(api, b);
  a.put('routine', 'r', { name: 'Pecho' }); await ya.run(); await yb.run();
  assert.equal(b.get('routine', 'r').name, 'Pecho');
  b.remove('routine', 'r'); await yb.run(); await ya.run();
  assert.equal(a.get('routine', 'r'), null);
});
test('descarga más de 1000 registros', async () => {
  const api = server(), a = new Store('a', memory()), b = new Store('a', memory());
  for (let i = 0; i < 1201; i++) a.put('workout', `d${i}`, {});
  await new Sync(api, a).run(); await new Sync(api, b).run();
  assert.equal(b.workouts().length, 1201);
});
