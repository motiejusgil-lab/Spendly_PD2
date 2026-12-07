import { request, query } from '../api.js';
import { CONFIG } from '../config.js';
import { el, link, button, typeLabel, empty } from '../ui.js';
import { pageHead, panelHead, metrics, countLabel, recordWords, table } from './components.js';
import { currentFilters, filterForm } from './filters.js';

export async function reports(user, navigate) {
  const values = currentFilters();
  const [categoriesResult, summaryResult, transactionsResult] = await Promise.all([
    request('/categories'),
    request('/reports/summary' + query(values)),
    request('/transactions' + query(values)),
  ]);
  const rows = transactionsResult.data;
  const summary = summaryResult.data;
  const category = categoriesResult.data.find((item) => String(item.id) === values.categoryId);
  const filterText = `Paieška: ${values.q || 'viskas'} · Kategorija: ${category?.name || 'visos'} · Tipas: ${values.type ? typeLabel(values.type) : 'visi'} · Nuo: ${values.from || 'pradžios'} · Iki: ${values.to || 'dabar'}`;
  const actions = el(
    'div',
    { class: 'actions no-print' },
    link('Atsisiųsti CSV', CONFIG.apiBase + '/reports/export.csv' + query(values), {
      symbol: 'file',
    }),
    button('Spausdinti', { kind: 'primary', symbol: 'print', onclick: () => window.print() }),
  );
  return el(
    'div',
    {},
    pageHead('Finansų ataskaita', 'Suvestinė pagal pasirinktą laikotarpį ir filtrus.', actions),
    filterForm(categoriesResult.data, values, '#/reports', navigate),
    el(
      'div',
      { class: 'print-title' },
      el('h1', {}, 'Spendly · Finansų ataskaita'),
      el('p', {}, user.role === 'admin' ? 'Visų naudotojų duomenys' : user.name),
    ),
    el(
      'div',
      { class: 'report-meta' },
      el('p', {}, filterText),
      el(
        'p',
        {},
        `Sudaryta: ${new Intl.DateTimeFormat('lt-LT', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Vilnius' }).format(new Date())} · Valiuta EUR · ${user.role === 'admin' ? 'Visi naudotojai' : 'Mano operacijos'}`,
      ),
    ),
    metrics(summary),
    el(
      'section',
      { class: 'panel section-gap report-table' },
      panelHead(
        'Visos filtruotos operacijos',
        `${countLabel(summary.count, recordWords)} · sumos eurais`,
      ),
      rows.length
        ? table(rows, user, { report: true })
        : empty('Operacijų nėra', 'Pasirinkti filtrai negrąžino įrašų.'),
    ),
  );
}
