import { el, icon, eur, date, pill } from '../ui.js';

export function pageHead(title, description, action) {
  return el(
    'div',
    { class: 'page-head' },
    el('div', {}, el('h1', {}, title), description && el('p', {}, description)),
    action,
  );
}
export function panelHead(title, description, action) {
  return el(
    'div',
    { class: 'panel-head' },
    el('div', {}, el('h2', {}, title), description && el('p', {}, description)),
    action,
  );
}

const pluralRules = new Intl.PluralRules('lt-LT');

export function countLabel(count, words) {
  const form = pluralRules.select(count);
  return `${count} ${words[form] || words.other}`;
}

export const recordWords = { one: 'įrašas', few: 'įrašai', other: 'įrašų' };
export const categoryWords = { one: 'kategorija', few: 'kategorijos', other: 'kategorijų' };

function metric(label, value, symbol, kind, desc) {
  return el(
    'article',
    { class: 'metric ' + kind },
    el('h2', { class: 'metric-top' }, label, el('span', { class: 'metric-icon' }, icon(symbol))),
    el('div', { class: 'metric-value' }, eur(value)),
    el('small', {}, desc),
  );
}
export function metrics(summary) {
  return el(
    'section',
    { class: 'metrics', 'aria-label': 'Finansų rodikliai' },
    metric('Likutis', summary.balanceCents, 'wallet', 'balance', 'Pajamos minus išlaidos'),
    metric('Pajamos', summary.incomeCents, 'down', 'income', 'Pasirinkto laikotarpio pajamos'),
    metric('Išlaidos', summary.expenseCents, 'up', 'expense', 'Pasirinkto laikotarpio išlaidos'),
  );
}
export function amount(row) {
  return el(
    'span',
    { class: row.type === 'income' ? 'positive-text' : 'negative-text' },
    (row.type === 'income' ? '+' : '−') + eur(row.amountCents),
  );
}
export function table(rows, user, { report = false, compact = false } = {}) {
  const owner = user.role === 'admin';
  const headings = [
    'Operacija',
    'Kategorija',
    ...(!compact ? ['Tipas'] : []),
    'Data',
    ...(owner ? ['Naudotojas'] : []),
    'Suma',
  ];
  const t = el(
    'table',
    {},
    el(
      'thead',
      {},
      el(
        'tr',
        {},
        headings.map((h, i) =>
          el('th', { scope: 'col', class: i === headings.length - 1 ? 'amount' : '' }, h),
        ),
      ),
    ),
    el(
      'tbody',
      {},
      rows.map((r) =>
        el(
          'tr',
          {},
          el(
            'td',
            {},
            report
              ? r.title
              : el('a', { class: 'table-title', href: '#/transactions/' + r.id }, r.title),
          ),
          el('td', {}, r.categoryName || '—'),
          !compact && el('td', {}, pill(r.type)),
          el('td', { class: 'nowrap' }, date(r.date)),
          owner && el('td', {}, r.ownerName || '—'),
          el('td', { class: 'amount' }, amount(r)),
        ),
      ),
    ),
  );
  return el(
    'div',
    {
      class: 'table-wrap',
      role: 'region',
      tabindex: '0',
      'aria-label': 'Operacijų lentelė, prireikus slinkite horizontaliai',
    },
    t,
  );
}
