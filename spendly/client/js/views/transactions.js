import { ApiError, request, query } from '../api.js';
import {
  el,
  button,
  link,
  field,
  formErrors,
  formMessage,
  busy,
  empty,
  date,
  today,
  typeLabel,
  pill,
  confirmDialog,
} from '../ui.js';
import { pageHead, panelHead, countLabel, recordWords, table, amount } from './components.js';
import { categoryOptions, transactionTypes, currentFilters, filterForm } from './filters.js';

export async function transactions(user, navigate) {
  const values = currentFilters();
  const [cats, txResponse] = await Promise.all([
    request('/categories'),
    request('/transactions' + query(values)),
  ]);
  const txList = txResponse.data;
  return el(
    'div',
    {},
    pageHead(
      'Operacijos',
      'Tvarkykite pajamas, išlaidas ir jų kategorijas.',
      link('Nauja operacija', '#/transactions/new', { kind: 'primary', symbol: 'plus' }),
    ),
    filterForm(cats.data, values, '#/transactions', navigate),
    el(
      'section',
      { class: 'panel' },
      panelHead('Operacijų sąrašas', countLabel(txList.length, recordWords)),
      txList.length
        ? table(txList, user)
        : empty('Įrašų nerasta', 'Pakeiskite filtrus arba pridėkite naują operaciją.'),
    ),
  );
}
function parseCents(value) {
  const v = value.trim().replace(',', '.');
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(v)) return NaN;
  const [a, b = ''] = v.split('.');
  return Number(a) * 100 + Number(b.padEnd(2, '0'));
}
export async function transactionForm(id, { showError, showFlash }) {
  const [catResult, item] = await Promise.all([
    request('/categories'),
    id ? request('/transactions/' + id) : Promise.resolve({ data: null }),
  ]);
  const cats = catResult.data,
    r = item.data;
  const kind = r?.type || 'expense';
  const f = el(
    'form',
    { class: 'form-stack' },
    formMessage(),
    el(
      'div',
      { class: 'form-grid' },
      field('type', 'Operacijos tipas', { choices: transactionTypes.slice(1), value: kind }),
      field('categoryId', 'Kategorija', {
        choices: categoryOptions(
          cats.filter((c) => c.type === kind),
          false,
        ),
        value: r?.categoryId || '',
        required: true,
      }),
      field('title', 'Pavadinimas', {
        value: r?.title || '',
        required: true,
        minlength: 2,
        maxlength: 120,
        placeholder: 'Pvz., maisto produktai',
      }),
      field('amountCents', 'Suma (€)', {
        value: r ? (r.amountCents / 100).toFixed(2) : '',
        required: true,
        inputmode: 'decimal',
        placeholder: '0,00',
        help: 'Teigiama suma, iki dviejų skaitmenų po kablelio.',
      }),
      field('date', 'Operacijos data', { type: 'date', value: r?.date || today(), required: true }),
      el(
        'div',
        { class: 'wide' },
        field('description', 'Pastabos', {
          multiline: true,
          value: r?.description || '',
          maxlength: 2000,
          placeholder: 'Papildoma informacija (neprivaloma)',
        }),
      ),
    ),
    el(
      'div',
      { class: 'actions' },
      button(id ? 'Išsaugoti pakeitimus' : 'Sukurti operaciją', {
        kind: 'primary',
        type: 'submit',
        symbol: 'check',
      }),
      link('Atšaukti', id ? '#/transactions/' + id : '#/transactions'),
    ),
  );
  const cat = f.elements.categoryId;
  const submit = f.querySelector('button[type=submit]');
  const info = el('div', { class: 'notice', hidden: true });
  f.prepend(info);
  function updateCats(keep) {
    const list = cats.filter((c) => c.type === f.elements.type.value);
    const v = keep ? cat.value : '';
    cat.replaceChildren(
      ...categoryOptions(list, false).map((c) => el('option', { value: c.value }, c.label)),
    );
    cat.value = v;
    if (![...cat.options].some((o) => o.value === v)) cat.value = '';
    submit.disabled = !list.length || f.getAttribute('aria-busy') === 'true';
    info.hidden = !!list.length;
    info.textContent = 'Šiam operacijos tipui nėra kategorijų. Kreipkitės į administratorių.';
  }
  f.elements.type.addEventListener('change', () => updateCats(false));
  updateCats(true);
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (f.getAttribute('aria-busy') === 'true' || submit.disabled) return;
    formErrors(f, null);
    const p = Object.fromEntries(new FormData(f));
    const cents = parseCents(p.amountCents);
    if (!Number.isSafeInteger(cents) || cents < 1) {
      formErrors(
        f,
        new ApiError('Patikrinkite sumą.', 422, {
          amountCents: 'Įveskite teigiamą sumą iki 9 999 999,99 €.',
        }),
      );
      return;
    }
    busy(f, true);
    try {
      const result = await request('/transactions' + (id ? '/' + id : ''), {
        method: id ? 'PATCH' : 'POST',
        body: {
          title: p.title.trim(),
          description: p.description.trim(),
          type: p.type,
          categoryId: Number(p.categoryId),
          amountCents: cents,
          date: p.date,
        },
      });
      showFlash(
        id ? 'Pakeitimai išsaugoti.' : 'Operacija sukurta.',
        '#/transactions/' + result.data.id,
      );
    } catch (err) {
      if (err.status === 401) showError(err);
      else formErrors(f, err);
    } finally {
      busy(f, false);
      updateCats(true);
    }
  });
  return el(
    'div',
    { class: 'narrow' },
    pageHead(
      id ? 'Redaguoti operaciją' : 'Nauja operacija',
      'Užpildykite duomenis apie pajamas arba išlaidas.',
    ),
    el('section', { class: 'panel' }, f),
  );
}
export async function transactionDetail(id, user, { showError, showFlash }) {
  const tx = (await request('/transactions/' + id)).data;
  const canEdit = user.role === 'admin' || Number(tx.ownerId) === Number(user.id);
  const del = button('Ištrinti', {
    kind: 'danger',
    symbol: 'trash',
    onclick: async () => {
      if (
        !(await confirmDialog(
          'Ištrinti operaciją?',
          `Operacija „${tx.title}“ bus pašalinta visam laikui.`,
        ))
      )
        return;
      del.disabled = true;
      try {
        await request('/transactions/' + id, { method: 'DELETE' });
        showFlash('Operacija ištrinta.', '#/transactions');
      } catch (e) {
        showError(e);
        del.disabled = false;
      }
    },
  });
  const details = [
    ['Kategorija', tx.categoryName],
    ['Data', date(tx.date)],
    ['Tipas', typeLabel(tx.type)],
    ['Savininkas', tx.ownerName || user.name],
  ];
  return el(
    'div',
    { class: 'narrow' },
    pageHead(
      tx.title,
      'Operacijos informacija',
      el(
        'div',
        { class: 'actions' },
        link('Grįžti', '#/transactions', { symbol: 'back' }),
        canEdit &&
          link('Redaguoti', '#/transactions/' + id + '/edit', { kind: 'primary', symbol: 'edit' }),
        canEdit && del,
      ),
    ),
    el(
      'section',
      { class: 'panel' },
      pill(tx.type),
      el('div', { class: 'metric-value section-gap' }, amount(tx)),
      el(
        'dl',
        { class: 'details' },
        details.map(([k, v]) => el('div', {}, el('dt', {}, k), el('dd', {}, v || '—'))),
      ),
      el('h2', {}, 'Pastabos'),
      el('p', { class: 'preline' }, tx.description || 'Pastabų nėra.'),
    ),
  );
}
