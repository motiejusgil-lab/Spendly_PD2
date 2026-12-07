import { request, query } from '../api.js';
import { el, date, today, link, empty } from '../ui.js';
import { pageHead, panelHead, metrics, table } from './components.js';

export async function dashboard(user) {
  const from = today().slice(0, 7) + '-01',
    to = today();
  const [summaryResponse, recentResponse] = await Promise.all([
    request('/reports/summary' + query({ from, to })),
    request('/transactions/recent'),
  ]);
  const summary = summaryResponse.data;
  const txList = recentResponse.data;
  return el(
    'div',
    {},
    pageHead(
      `Sveiki, ${user.name}!`,
      'Jūsų finansų apžvalga · ' +
        date(from) +
        ' – ' +
        date(to) +
        (user.role === 'admin' ? ' · Visi naudotojai' : ''),
      link('Nauja operacija', '#/transactions/new', { kind: 'primary', symbol: 'plus' }),
    ),
    metrics(summary),
    el(
      'section',
      { class: 'panel' },
      panelHead(
        'Naujausios operacijos',
        'Paskutiniai penki įrašai',
        link('Visos operacijos', '#/transactions', { kind: 'ghost', symbol: 'arrow' }),
      ),
      txList.length
        ? table(txList, user, { compact: true })
        : empty(
            'Dar nėra operacijų',
            'Pridėkite pirmą pajamų arba išlaidų įrašą.',
            link('Pridėti operaciją', '#/transactions/new', { kind: 'primary', symbol: 'plus' }),
          ),
    ),
  );
}
