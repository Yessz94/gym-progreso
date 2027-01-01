// Ejecuta schema.sql en un PostgreSQL real (PGlite) y comprueba la privacidad.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

const ANA = '00000000-0000-0000-0000-00000000000a', LUIS = '00000000-0000-0000-0000-00000000000b';

test('cada persona solo accede a lo suyo y gana lo más reciente', async () => {
  const db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create schema auth;
    create table auth.users (id uuid primary key);
    insert into auth.users values ('${ANA}'), ('${LUIS}');
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('app.uid', true), '')::uuid $$;
    grant usage on schema auth, public to anon, authenticated;`);
  const sql = await readFile(new URL('../supabase/schema.sql', import.meta.url), 'utf8');
  await db.exec(sql); await db.exec(sql); // repetible
  const as = async (role, uid, q) => {
    await db.exec(`reset role; select set_config('app.uid', '${uid}', false); set role ${role};`);
    return db.query(q);
  };
  const up = (uid, n, at) => `insert into records (user_id, kind, id, data, updated_at) values ('${uid}', 'workout', 'd', '{"n":${n}}', '${at}')
    on conflict (user_id, kind, id) do update set data = excluded.data, updated_at = excluded.updated_at`;

  await as('authenticated', ANA, up(ANA, 1, '2027-01-02'));
  assert.equal((await as('authenticated', LUIS, 'select * from records')).rows.length, 0);
  await assert.rejects(as('authenticated', LUIS, up(ANA, 9, '2027-02-01')), /row-level security/);
  await as('authenticated', LUIS, `update records set data = '{}'`);
  await as('authenticated', LUIS, 'delete from records');
  await assert.rejects(as('anon', '', 'select * from records'), /permission denied/);

  await as('authenticated', ANA, up(ANA, 0, '2027-01-01')); // llega tarde
  assert.equal((await as('authenticated', ANA, 'select data from records')).rows[0].data.n, 1);
  await as('authenticated', ANA, up(ANA, 2, '2027-01-03'));
  assert.equal((await as('authenticated', ANA, 'select data from records')).rows[0].data.n, 2);
});
