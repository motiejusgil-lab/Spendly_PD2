import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { request, query } from '../../client/js/api.js';
const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });

const originalFetch = globalThis.fetch;
const calls = [];

function mock(...responses) {
  calls.length = 0;
  globalThis.fetch = async (url, options) => {
    calls.push({ url, ...options, headers: { ...options.headers } });
    assert.ok(responses.length, 'Nenumatyta užklausa į ' + url);
    return responses.shift();
  };
}
function tokens(value) {
  return json({ data: { csrfToken: value } });
}
try {
  await test('Užklausoje paliekami tik užpildyti filtrai ir tos pačios svetainės sesija', async () => {
    const filters = { q: '  Kuras  ', categoryId: '2', type: 'expense', from: '', to: '  ' };
    const suffix = query(filters);
    assert.equal(suffix, '?q=Kuras&categoryId=2&type=expense');
    const records = [
      { id: 8, title: 'Kuras' },
      { id: 3, title: 'Kuras' },
    ];
    mock(json({ data: records }));
    const result = await request('/transactions' + suffix);
    assert.deepEqual(result.data, records);
    assert.equal(calls[0].credentials, 'same-origin');
    assert.equal(calls[0].url, '/api/transactions' + suffix);
  });
  await test('Keitimai naudoja tą patį CSRF žetoną, o tuščias 204 atsakymas priimamas', async () => {
    const body = {
      title: 'Kuras',
      description: '',
      type: 'expense',
      categoryId: 2,
      amountCents: 1234,
      date: '2026-12-01',
    };
    mock(
      tokens('a'),
      json({ data: { id: 5, ...body } }, 201),
      json({ data: { id: 5, ...body, title: 'Naujas' } }),
      new Response(null, { status: 204 }),
    );
    assert.equal((await request('/transactions', { method: 'POST', body })).data.id, 5);
    await request('/transactions/5', { method: 'PATCH', body: { title: 'Naujas' } });
    assert.deepEqual(await request('/transactions/5', { method: 'DELETE' }), { data: null });
    assert.deepEqual(
      calls.map((x) => x.url),
      ['/api/auth/csrf', '/api/transactions', '/api/transactions/5', '/api/transactions/5'],
    );
    assert.deepEqual(
      calls.slice(1).map((c) => c.headers['X-CSRF-Token']),
      ['a', 'a', 'a'],
    );
    assert.deepEqual(JSON.parse(calls[1].body), body);
  });
  await test('Suvestinė perduoda įrašų skaičių ir sumas centais', async () => {
    const summary = { incomeCents: 197000, expenseCents: 53969, balanceCents: 143031, count: 7 };
    mock(json({ data: summary }));
    assert.deepEqual((await request('/reports/summary')).data, summary);
  });
  await test('Prisijungus gaunamas naujos sesijos CSRF žetonas', async () => {
    const { request, csrf } = await import('../../client/js/api.js?login');
    mock(tokens('before'), json({ data: { id: 1, role: 'user' }, csrfToken: 'after' }));
    await request('/auth/login', {
      method: 'POST',
      body: { email: 'demo@spendly.test', password: 'example' },
    });
    assert.equal(await csrf(), 'after');
    assert.equal(calls.length, 2);
    assert.equal(calls[1].headers['X-CSRF-Token'], 'before');
  });
  await test('Laukų klaidos rodomos, o atsakymo 500 techninės detalės slepiamos', async () => {
    for (const status of [401, 403, 404, 409, 422]) {
      mock(
        json(
          { error: { code: 'TEST', message: 'Klaida', fieldErrors: { title: 'Netinka' } } },
          status,
        ),
      );
      await assert.rejects(
        request('/transactions'),
        (e) => e.status === status && e.fieldErrors.title === 'Netinka',
      );
    }
    mock(json({ error: { message: 'SQL stack trace', fieldErrors: { sql: 'secret' } } }, 500));
    await assert.rejects(
      request('/transactions'),
      (e) => e.status === 500 && !e.message.includes('SQL') && !e.fieldErrors.sql,
    );
  });
  await test('Keitimo užklausai reikalingas galiojantis CSRF žetonas', async () => {
    const { request } = await import('../../client/js/api.js?missingToken');
    mock(json({ data: {} }));
    await assert.rejects(request('/transactions/5', { method: 'DELETE' }));
    assert.equal(calls.length, 1);
  });
  await test('Pasibaigęs CSRF žetonas atnaujinamas ir užklausa kartojama vieną kartą', async () => {
    const { request } = await import('../../client/js/api.js?expiredToken');
    const invalid = () => json({ error: { code: 'CSRF_INVALID' } }, 403);
    mock(tokens('old'), invalid(), tokens('new'), invalid());
    await assert.rejects(request('/transactions/5', { method: 'DELETE' }), {
      code: 'CSRF_INVALID',
    });
    assert.deepEqual(
      calls.map(({ url, headers }) => [url, headers['X-CSRF-Token']]),
      [
        ['/api/auth/csrf', undefined],
        ['/api/transactions/5', 'old'],
        ['/api/auth/csrf', undefined],
        ['/api/transactions/5', 'new'],
      ],
    );
  });
  await test('CSV nuoroda perima filtrus, o spausdinimas naudoja naršyklės komandą', async () => {
    const app = await readFile(
      new URL('../../client/js/views/reports.js', import.meta.url),
      'utf8',
    );
    assert.match(
      app,
      /link\(\s*['\x22]Atsisiųsti CSV['\x22],\s*CONFIG\.apiBase\s*\+\s*['\x22]\/reports\/export\.csv['\x22]\s*\+\s*query\(values\)/,
    );
    assert.match(app, /onclick:\s*\(\)\s*=>\s*window\.print\(\)/);
    assert.doesNotMatch(
      app,
      /pageSize|\.meta\b|averageExpenseCents|categoryTotals|\/actions|\/receipt|\/status|innerHTML|localStorage/,
    );
  });
} finally {
  globalThis.fetch = originalFetch;
}
