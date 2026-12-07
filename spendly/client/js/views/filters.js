import { ApiError, query } from '../api.js';
import { el, field, button, link, formMessage, formErrors, typeLabel } from '../ui.js';

const filterFields = ['q', 'categoryId', 'type', 'from', 'to'];
export const transactionTypes = [
  { value: '', label: 'Visi tipai' },
  { value: 'expense', label: 'Išlaidos' },
  { value: 'income', label: 'Pajamos' },
];

export const categoryOptions = (categories, all = true) => [
  { value: '', label: all ? 'Visos kategorijos' : 'Pasirinkite kategoriją' },
  ...categories.map((c) => ({
    value: c.id,
    label: c.name + (all ? ' · ' + typeLabel(c.type) : ''),
  })),
];

export function currentFilters() {
  const params = new URLSearchParams(location.hash.split('?')[1] || '');
  return Object.fromEntries(
    filterFields.map((fieldName) => [fieldName, (params.get(fieldName) || '').trim()]),
  );
}
export function filterForm(categories, values, route, navigate) {
  const f = el(
    'form',
    { class: 'filters' },
    field('q', 'Paieška', {
      value: values.q,
      placeholder: 'Pavadinimas, pastaba ar kategorija',
      maxlength: 120,
    }),
    field('categoryId', 'Kategorija', {
      choices: categoryOptions(categories),
      value: values.categoryId,
    }),
    field('type', 'Tipas', { choices: transactionTypes, value: values.type }),
    field('from', 'Nuo', { type: 'date', value: values.from }),
    field('to', 'Iki', { type: 'date', value: values.to }),
    el(
      'div',
      { class: 'actions' },
      button('Filtruoti', { kind: 'primary', type: 'submit', symbol: 'search' }),
      link('Išvalyti filtrus', route),
      formMessage(),
    ),
  );
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const p = Object.fromEntries(new FormData(f));
    if (p.from && p.to && p.from > p.to) {
      formErrors(
        f,
        new ApiError('Patikrinkite laikotarpį.', 422, {
          to: 'Pabaiga negali būti ankstesnė už pradžią.',
        }),
      );
      return;
    }
    navigate(route + query(p));
  });
  return el('section', { class: 'panel filter-panel no-print', 'aria-label': 'Filtrai' }, f);
}
