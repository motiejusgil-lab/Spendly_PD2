import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { seedDatabase } from '../database/seed.js';
import { createApp } from '../server/app.js';
import { loadConfig } from '../server/config.js';

let dataDir, config, db, server, origin;
const unexpectedErrors = [];

async function start() {
  const instance = createApp(config, { error: (entry) => unexpectedErrors.push(entry) });
  db = instance.db;
  server = instance.app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  origin = 'http://127.0.0.1:' + server.address().port;
}

async function stop() {
  await new Promise((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve())),
  );
  db.close();
}

before(async () => {
  dataDir = await mkdtemp(path.join(process.cwd(), 'var-test-'));
  config = loadConfig({ DATA_DIR: dataDir });
  await start();
  await seedDatabase(db);
});

after(async () => {
  await stop();
  assert.equal(path.dirname(path.resolve(dataDir)), path.resolve(process.cwd()));
  assert.ok(path.basename(dataDir).startsWith('var-test-'));
  await rm(dataDir, { recursive: true, force: true });
  assert.deepEqual(unexpectedErrors, []);
});

test('Serveris pateikia puslapį, jo JavaScript ir stilius', async () => {
  const homepage = await fetch(origin);
  assert.equal(homepage.status, 200);
  const html = await homepage.text();
  for (const [file, type] of [
    ['js/app.js', 'javascript'],
    ['css/style.css', 'text/css'],
  ]) {
    assert.ok(html.includes('"' + file + '"'));
    const response = await fetch(origin + '/' + file);
    assert.equal(response.status, 200);
    assert.ok(response.headers.get('content-type').includes(type));
    assert.ok((await response.text()).length > 0);
  }
});

class Client {
  cookie = '';

  async request(route, { method = 'GET', body, token, raw, csrf = true } = {}) {
    if (method !== 'GET' && csrf && token === undefined) {
      token = (await this.request('/auth/csrf')).data.csrfToken;
    }
    const headers = {};
    if (this.cookie) headers.Cookie = this.cookie;
    if (token) headers['X-CSRF-Token'] = token;
    if (body !== undefined || raw !== undefined) headers['Content-Type'] = 'application/json';
    const response = await fetch(origin + '/api' + route, {
      method,
      headers,
      body: raw ?? JSON.stringify(body),
    });
    const setCookie = response.headers.get('set-cookie');
    if (setCookie) this.cookie = setCookie.split(';')[0];
    const bytes = Buffer.from(await response.arrayBuffer());
    const json = response.headers.get('content-type')?.includes('application/json')
      ? JSON.parse(bytes.toString('utf8'))
      : {};
    return { status: response.status, headers: response.headers, bytes, ...json };
  }

  async login(email = 'demo@spendly.test', password = 'SpendlyDemo123!') {
    const result = await this.request('/auth/login', { method: 'POST', body: { email, password } });
    assert.equal(result.status, 200);
    return result;
  }
}

const operation = {
  title: 'Žieminė kepurė',
  description: 'Pavyzdys',
  type: 'expense',
  categoryId: 1,
  amountCents: 349,
  date: '2026-02-28',
};

test('Registracija atmeta jau naudojamą el. paštą, svečiai nemato apsaugotų duomenų', async () => {
  const client = new Client();
  for (const route of [
    '/auth/me',
    '/transactions',
    '/transactions/recent',
    '/categories',
    '/reports/export.csv',
  ]) {
    assert.equal((await client.request(route)).status, 401);
  }
  const account = {
    name: 'Rasa Test',
    email: 'rasa@spendly.test',
    password: 'RasaDemonstracija2026!',
  };
  const result = await client.request('/auth/register', { method: 'POST', body: account });
  assert.equal(result.status, 201);
  assert.equal(result.data.role, 'user');
  assert.equal(Object.hasOwn(result.data, 'password'), false);
  const { password_hash: encoded } = db
    .prepare('SELECT password_hash FROM users WHERE email = ?')
    .get(account.email);
  assert.match(encoded, /^[0-9a-f]{32}\$[0-9a-f]{128}$/);
  assert.equal(
    (await client.request('/auth/register', { method: 'POST', body: account })).status,
    409,
  );
  assert.equal(
    (
      await client.request('/auth/register', {
        method: 'POST',
        body: { ...account, role: 'admin' },
      })
    ).status,
    422,
  );
  assert.equal((await client.login(account.email, account.password)).data.role, 'user');
});

test('Prisijungimas pakeičia sesiją, atsijungimas panaikina prieigą ir tikrinamas CSRF', async () => {
  const client = new Client();
  const oldToken = (await client.request('/auth/csrf')).data.csrfToken;
  const oldCookie = client.cookie;
  const bad = await client.request('/auth/login', {
    method: 'POST',
    body: { email: 'demo@spendly.test', password: 'neteisingas' },
  });
  assert.equal(bad.status, 401);
  const missing = await client.request('/auth/login', {
    method: 'POST',
    body: { email: 'nera@spendly.test', password: 'neteisingas' },
  });
  assert.equal(missing.status, bad.status);
  assert.deepEqual(missing.error, bad.error);
  const { headers, csrfToken } = await client.login();
  assert.notEqual(client.cookie, oldCookie);
  assert.match(csrfToken, /^[\da-f]{64}$/);
  assert.notEqual(csrfToken, oldToken);
  assert.match(headers.get('set-cookie'), /HttpOnly/i);
  assert.match(headers.get('set-cookie'), /SameSite=Lax/i);
  assert.equal((await client.request('/auth/me')).data.email, 'demo@spendly.test');
  assert.equal(
    (await client.request('/transactions', { method: 'POST', csrf: false, body: operation }))
      .status,
    403,
  );
  assert.equal(
    (await client.request('/transactions', { method: 'POST', token: oldToken, body: operation }))
      .status,
    403,
  );
  const authenticatedCookie = client.cookie;
  assert.equal(
    (await client.request('/auth/logout', { method: 'POST', token: csrfToken })).status,
    204,
  );
  client.cookie = authenticatedCookie;
  assert.equal((await client.request('/auth/me')).status, 401);
});

test('Operacijų CRUD, saugoma nuosavybė ir matomos administratoriaus teisės', async () => {
  const client = new Client();
  const other = new Client();
  const admin = new Client();
  await client.login();
  await other.login('kitas@spendly.test');
  await admin.login('admin@spendly.test', 'SpendlyAdmin123!');
  const { data: all } = await client.request('/transactions');
  const { data: recent } = await client.request('/transactions/recent');
  assert.ok(all.length > 5);
  assert.deepEqual(recent, all.slice(0, 5));
  const created = await client.request('/transactions', { method: 'POST', body: operation });
  assert.equal(created.status, 201);
  assert.equal(created.data.categoryName, 'Maistas');
  const route = '/transactions/' + created.data.id;
  assert.equal((await client.request(route)).data.title, operation.title);
  assert.equal((await other.request(route)).status, 404);
  assert.equal(
    (await other.request(route, { method: 'PATCH', body: { title: 'Pakeista' } })).status,
    404,
  );
  assert.equal((await other.request(route, { method: 'DELETE' })).status, 404);
  assert.equal((await admin.request(route)).data.ownerId, created.data.ownerId);
  const mismatchedCategory = await client.request(route, {
    method: 'PATCH',
    body: { categoryId: 5 },
  });
  assert.equal(mismatchedCategory.status, 422);
  assert.equal((await client.request(route)).data.categoryId, operation.categoryId);
  const patched = await client.request(route, { method: 'PATCH', body: { amountCents: 541 } });
  assert.equal(patched.data.amountCents, 541);
  assert.equal(patched.data.title, operation.title);
  assert.equal((await client.request(route, { method: 'DELETE' })).status, 204);
  assert.equal((await client.request(route)).status, 404);
});

test('Kategorijų CRUD, vaidmenys, unikalumas ir nuorodų vientisumas', async () => {
  const client = new Client();
  const admin = new Client();
  await client.login();
  await admin.login('admin@spendly.test', 'SpendlyAdmin123!');
  const body = { name: 'Mokslai', type: 'expense' };
  assert.equal((await client.request('/categories', { method: 'POST', body })).status, 403);
  const created = await admin.request('/categories', { method: 'POST', body });
  assert.equal(created.status, 201);
  const route = '/categories/' + created.data.id;
  assert.ok((await client.request('/categories')).data.some((item) => item.id === created.data.id));
  assert.equal((await admin.request('/categories', { method: 'POST', body })).status, 409);
  assert.equal((await client.request(route, { method: 'PATCH', body })).status, 403);
  assert.equal((await client.request(route, { method: 'DELETE' })).status, 403);
  assert.equal(
    (await admin.request(route, { method: 'PATCH', body: { ...body, name: 'Studijos' } })).data
      .name,
    'Studijos',
  );
  assert.equal((await admin.request(route, { method: 'DELETE' })).status, 204);
  assert.equal((await admin.request('/categories/1', { method: 'DELETE' })).status, 409);
  assert.equal(
    (
      await admin.request('/categories/1', {
        method: 'PATCH',
        body: { name: 'Maistas', type: 'income' },
      })
    ).status,
    409,
  );
  assert.throws(() => db.prepare('DELETE FROM categories WHERE id = ?').run(1), /FOREIGN KEY/);
  assert.throws(
    () => db.prepare("UPDATE transactions SET type = 'income' WHERE id = ?").run(3),
    /Invalid category/,
  );
});

test('Netinkama įvestis išsaugoti neleidžiama ir klaidoms priskiriami laukai', async () => {
  const client = new Client();
  await client.login();
  for (const [field, value] of [
    ['title', '  '],
    ['title', 'a'.repeat(121)],
    ['description', []],
    ['amountCents', 0],
    ['amountCents', 1.5],
    ['amountCents', 1000000000],
    ['date', '2026-02-29'],
    ['type', 'unknown'],
    ['categoryId', 9999],
    ['categoryId', 5],
  ]) {
    const response = await client.request('/transactions', {
      method: 'POST',
      body: { ...operation, [field]: value },
    });
    assert.equal(response.status, 422);
    assert.ok(response.error.fieldErrors[field]);
  }
  assert.equal((await client.request('/transactions', { method: 'POST', raw: '{' })).status, 400);
  assert.equal(
    (await client.request('/transactions', { method: 'POST', body: { title: 'x'.repeat(40000) } }))
      .status,
    413,
  );
  assert.equal((await client.request('/transactions?from=2026-01-03&to=2026-01-01')).status, 422);
  assert.equal((await client.request('/transactions?q=vienas&q=du')).status, 422);
  assert.deepEqual((await client.request('/transactions?q=%25')).data, []);
});

test('Kombinuoti filtrai, sumos ir CSV naudoja tą pačią duomenų aibę', async () => {
  const client = new Client();
  await client.login();
  const first = await client.request('/transactions', {
    method: 'POST',
    body: { ...operation, description: '- pavyzdys' },
  });
  const second = await client.request('/transactions', {
    method: 'POST',
    body: { ...operation, title: 'Žieminė striukė', categoryId: 2, amountCents: 900 },
  });
  assert.equal(first.status, 201);
  assert.equal(second.status, 201);
  const query =
    '?' +
    new URLSearchParams({
      q: 'žIEMINĖ',
      categoryId: 1,
      type: 'expense',
      from: '2026-02-01',
      to: '2026-02-28',
    });
  const list = await client.request('/transactions' + query);
  assert.deepEqual(
    list.data.map((row) => row.id),
    [first.data.id],
  );
  assert.deepEqual((await client.request('/reports/summary' + query)).data, {
    incomeCents: 0,
    expenseCents: 349,
    balanceCents: -349,
    count: 1,
  });
  assert.equal(
    (await client.request('/transactions?q=maistas')).data.every(
      (row) => row.categoryName === 'Maistas',
    ),
    true,
  );
  const csv = await client.request('/reports/export.csv' + query);
  assert.equal(csv.status, 200);
  assert.match(csv.headers.get('content-disposition'), /attachment; filename="spendly.csv"/);
  assert.deepEqual([...csv.bytes.subarray(0, 3)], [239, 187, 191]);
  assert.match(csv.bytes.toString(), /Žieminė kepurė.*3,49/u);
  assert.ok(csv.bytes.toString().includes('"\t- pavyzdys"'));
  assert.doesNotMatch(csv.bytes.toString(), /Žieminė striukė|Kito naudotojo/u);
  assert.ok(
    (await client.request('/transactions?type=income')).data.every((row) => row.type === 'income'),
  );
  assert.deepEqual((await client.request('/reports/summary?from=2025-01-01&to=2025-01-01')).data, {
    incomeCents: 0,
    expenseCents: 0,
    balanceCents: 0,
    count: 0,
  });
});

test('Po serverio perkrovimo sesija pasibaigia, o SQLite įrašas išlieka', async () => {
  const client = new Client();
  await client.login();
  const { data } = await client.request('/transactions', { method: 'POST', body: operation });
  await stop();
  await start();
  assert.equal((await client.request('/auth/me')).status, 401);
  await client.login();
  assert.equal((await client.request('/transactions/' + data.id)).data.title, operation.title);
});

test('Statiniai resursai, saugumo antraštės ir autentifikavimo dažnio riba', async () => {
  const page = await fetch(origin);
  assert.equal(page.status, 200);
  assert.match(page.headers.get('content-security-policy'), /frame-ancestors 'none'/);
  assert.equal(page.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(page.headers.get('x-powered-by'), null);
  assert.equal((await fetch(origin + '/.env')).status, 404);
  assert.equal((await fetch(origin + '/server/config.js')).status, 404);
  const client = new Client();
  let response;
  for (let count = 0; count <= 20; count++) {
    response = await client.request('/auth/login', { method: 'POST', body: {} });
    if (response.status === 429) break;
    assert.equal(response.status, 422);
  }
  assert.equal(response.status, 429);
  assert.ok(Number(response.headers.get('retry-after')) > 0);
});
