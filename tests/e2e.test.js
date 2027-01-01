// Prueba la app real en Chromium con un Supabase simulado. Requiere Playwright instalado.
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = new URL('../', import.meta.url), TYPES = { js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', html: 'text/html', png: 'image/png', webmanifest: 'application/manifest+json' };
const serve = (config) => new Promise((ok) => {
  const srv = http.createServer(async (q, r) => {
    const p = q.url.split('?')[0].slice(1) || 'index.html';
    try { const b = p === 'js/config.js' && config ? config : await readFile(new URL(p, root)); r.writeHead(200, { 'content-type': TYPES[p.split('.').pop()] }); r.end(b); }
    catch { r.writeHead(404); r.end(); }
  }).listen(0, () => ok({ url: `http://localhost:${srv.address().port}/`, close: () => { srv.closeAllConnections(); srv.close(); } }));
});

function fakeSupabase() {
  const users = new Map(), rows = new Map(), cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const session = (u) => { const exp = Math.floor(Date.now() / 1000) + 3600; return { access_token: `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: u.id, exp })}.x`, token_type: 'bearer', expires_in: 3600, expires_at: exp, refresh_token: u.id, user: { id: u.id, email: u.email, aud: 'authenticated' } }; };
  const handle = async (route) => {
    const q = route.request(), url = new URL(q.url()), json = (b, status = 200) => route.fulfill({ status, headers: cors, contentType: 'application/json', body: JSON.stringify(b) });
    if (q.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    if (url.pathname.endsWith('/signup')) { const b = q.postDataJSON(); const u = { ...b, id: `id-${users.size}` }; users.set(b.email, u); return json(session(u)); }
    if (url.pathname.endsWith('/token')) { const b = q.postDataJSON(), u = b.email ? users.get(b.email) : [...users.values()].find((x) => x.id === b.refresh_token); return !u || (b.email && u.password !== b.password) ? json({ error_code: 'invalid_credentials', msg: 'x' }, 400) : json(session(u)); }
    if (url.pathname.includes('/auth/')) return json({});
    const token = (q.headers().authorization || '').split('.')[1];
    const uid = JSON.parse(Buffer.from(token, 'base64url')).sub;
    if (q.method() === 'POST') { for (const r of q.postDataJSON()) { assert.equal(r.user_id, uid); rows.set(`${uid}/${r.kind}/${r.id}`, r); } return json(null, 201); }
    return json([...rows.values()].filter((r) => r.user_id === uid).slice(Number(url.searchParams.get('offset') || 0)).slice(0, 500));
  };
  return { rows, attach: (ctx) => ctx.route('https://prueba.supabase.co/**', handle) };
}
const CONFIG = `export const SUPABASE_URL='https://prueba.supabase.co';export const SUPABASE_KEY='sb_publishable_x';`;
const phone = { viewport: { width: 390, height: 844 }, locale: 'es-ES' };
async function open(browser, url, fake) {
  const ctx = await browser.newContext(phone); if (fake) await fake.attach(ctx);
  const page = await ctx.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url); return { ctx, page, errors };
}
const signup = async (p, email) => { await p.getByText('Crear una cuenta').click(); await p.fill('#email', email); await p.fill('#pass', 'clave-larga-1'); await p.getByRole('button', { name: 'Crear cuenta' }).click(); await p.getByRole('heading', { name: 'Hoy' }).waitFor(); };
const addExercise = async (p, name) => { await p.getByRole('button', { name: 'Añadir ejercicio' }).click(); await p.getByRole('button', { name, exact: true }).click(); };

test('app completa', { concurrency: true }, async (t) => {
  const browser = await chromium.launch(), demo = await serve("export const SUPABASE_URL='';export const SUPABASE_KEY='';"), live = await serve(CONFIG);
  t.after(async () => { await browser.close(); demo.close(); live.close(); });

  const demoRun = t.test('modo prueba: rutina, series, libras, calendario y progreso', async () => {
    const { page: p, errors, ctx } = await open(browser, demo.url);
    await p.getByRole('link', { name: 'Rutinas' }).click(); await p.getByText('Nueva rutina').click();
    await p.fill('#r-name', 'Pecho');
    for (const c of await p.locator('.days input').all()) await c.check();
    await addExercise(p, 'Press de banca'); await p.getByText('Guardar rutina').click();
    await p.getByRole('link', { name: 'Hoy' }).click(); await p.getByText('Empezar').click();
    assert.equal(await p.locator('.attend').getAttribute('aria-pressed'), 'false');
    await p.getByLabel('Press de banca, serie 1, kg').fill('22,5'); await p.getByLabel('Press de banca, serie 1, reps').fill('10');
    assert.equal(await p.locator('.attend').getAttribute('aria-pressed'), 'true');
    await p.reload(); assert.equal(await p.getByLabel('Press de banca, serie 1, kg').inputValue(), '22,5');
    await p.getByRole('link', { name: 'Ajustes' }).click(); await p.getByText('Libras').click();
    await p.getByRole('link', { name: 'Hoy' }).click(); assert.equal(await p.getByLabel('Press de banca, serie 1, lb').inputValue(), '49,6');
    await p.getByRole('link', { name: 'Calendario' }).click(); await p.locator('.cell.went').waitFor(); assert.equal(await p.locator('.cell.went').count(), 1);
    await p.getByRole('link', { name: 'Progreso' }).click(); assert.match(await p.locator('.records').innerText(), /49,6 lb × 10/);
    assert.deepEqual(errors, []); await ctx.close();
  });

  const liveRun = t.test('cuentas: otro móvil ve lo mismo, otra persona no, y funciona sin conexión', async () => {
    const fake = fakeSupabase(), a = await open(browser, live.url, fake), p = a.page;
    await signup(p, 'ana@example.com'); await addExercise(p, 'Sentadilla');
    await p.getByLabel('Sentadilla, serie 1, kg').fill('80'); await p.getByLabel('Sentadilla, serie 1, reps').fill('5');
    await p.getByText('Guardado', { exact: true }).waitFor();

    const b = await open(browser, live.url, fake);
    await b.page.fill('#email', 'ana@example.com'); await b.page.fill('#pass', 'mala'); await b.page.getByRole('button', { name: 'Entrar' }).click();
    await b.page.getByText('no coinciden').waitFor();
    await b.page.fill('#pass', 'clave-larga-1'); await b.page.getByRole('button', { name: 'Entrar' }).click();
    await b.page.getByLabel('Sentadilla, serie 1, kg').waitFor(); assert.equal(await b.page.getByLabel('Sentadilla, serie 1, kg').inputValue(), '80');
    await b.page.getByRole('link', { name: 'Ajustes' }).click(); await b.page.getByText('Cerrar sesión').click();
    await b.page.getByText('Entra en tu cuenta').waitFor();
    await signup(b.page, 'luis@example.com'); await b.page.waitForTimeout(500);
    assert.equal(await b.page.getByText('Sentadilla').count(), 0);

    // Sesión caducada + sin señal: la app abre igual y guarda.
    await p.evaluate(() => navigator.serviceWorker.ready);
    await p.evaluate(() => { const k = Object.keys(localStorage).find((x) => x.endsWith('auth-token')), v = JSON.parse(localStorage[k]); v.expires_at = 1; localStorage[k] = JSON.stringify(v); });
    await a.ctx.unroute('https://prueba.supabase.co/**'); await a.ctx.route('https://prueba.supabase.co/**', (r) => r.abort()); await a.ctx.setOffline(true);
    await p.reload(); await p.getByLabel('Sentadilla, serie 1, reps').fill('7'); await p.waitForTimeout(3000);
    await p.reload(); assert.equal(await p.getByLabel('Sentadilla, serie 1, reps').inputValue(), '7');
    await a.ctx.unroute('https://prueba.supabase.co/**'); await fake.attach(a.ctx); await a.ctx.setOffline(false);
    await p.getByText('Guardado', { exact: true }).waitFor({ timeout: 60000 });
    assert.equal([...fake.rows.values()].find((r) => r.kind === 'workout').data.entries[0].sets[0].reps, 7);
    // Cerrar sesión sin señal también la cierra de verdad.
    await a.ctx.unroute('https://prueba.supabase.co/**'); await a.ctx.route('https://prueba.supabase.co/**', (r) => r.abort());
    await p.getByRole('link', { name: 'Ajustes' }).click(); await p.getByText('Cerrar sesión').click();
    await p.getByText('Entra en tu cuenta').waitFor();
    await p.waitForFunction(() => !Object.keys(localStorage).some((k) => /^sb-|^gym/.test(k)), null, { timeout: 60000 });
    await p.reload(); await p.getByText('Entra en tu cuenta').waitFor();
    assert.deepEqual([...a.errors, ...b.errors], []);
  });
  await Promise.all([demoRun, liveRun]);
});
