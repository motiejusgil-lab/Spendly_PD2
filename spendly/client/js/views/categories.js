import { ApiError, request } from '../api.js';
import {
  el,
  button,
  field,
  formErrors,
  formMessage,
  busy,
  empty,
  pill,
  confirmDialog,
} from '../ui.js';
import { pageHead, panelHead, countLabel, categoryWords } from './components.js';
import { transactionTypes } from './filters.js';

export async function categories(user, { showError, showFlash }) {
  if (user.role !== 'admin') throw new ApiError('Ši sritis skirta administratoriui.', 403);
  const cats = await request('/categories').then((response) => response.data);
  const form = el(
    'form',
    { class: 'form-stack' },
    formMessage(),
    field('name', 'Kategorijos pavadinimas', { required: true, minlength: 2, maxlength: 60 }),
    field('type', 'Tipas', { choices: transactionTypes.slice(1), value: 'expense' }),
    button('Pridėti kategoriją', { kind: 'primary', symbol: 'plus', type: 'submit' }),
  );
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (form.getAttribute('aria-busy') === 'true') return;
    busy(form, true);
    formErrors(form, null);
    try {
      await request('/categories', {
        method: 'POST',
        body: Object.fromEntries(new FormData(form)),
      });
      showFlash('Kategorija pridėta.', '#/categories');
    } catch (err) {
      if (err.status === 401) showError(err);
      else formErrors(form, err);
    } finally {
      busy(form, false);
    }
  });
  function edit(c) {
    const d = el('dialog', { class: 'confirm' }, el('h2', {}, 'Redaguoti kategoriją'));
    const f = el(
      'form',
      { class: 'form-stack' },
      formMessage(),
      field('name', 'Pavadinimas', { value: c.name, required: true, minlength: 2, maxlength: 60 }),
      field('type', 'Tipas', { choices: transactionTypes.slice(1), value: c.type }),
      el(
        'div',
        { class: 'actions right' },
        button('Atšaukti', { onclick: () => d.close() }),
        button('Išsaugoti', { kind: 'primary', type: 'submit' }),
      ),
    );
    d.append(f);
    document.body.append(d);
    d.addEventListener('close', () => d.remove(), { once: true });
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (f.getAttribute('aria-busy') === 'true') return;
      busy(f, true);
      formErrors(f, null);
      try {
        await request('/categories/' + c.id, {
          method: 'PATCH',
          body: Object.fromEntries(new FormData(f)),
        });
        d.close();
        showFlash('Kategorija atnaujinta.', '#/categories');
      } catch (err) {
        if (err.status === 401) {
          d.close();
          showError(err);
        } else formErrors(f, err);
      } finally {
        busy(f, false);
      }
    });
    d.showModal();
  }
  const t = el(
    'table',
    {},
    el(
      'thead',
      {},
      el(
        'tr',
        {},
        ['Kategorija', 'Tipas', 'Veiksmai'].map((x) => el('th', { scope: 'col' }, x)),
      ),
    ),
    el(
      'tbody',
      {},
      cats.map((c) => {
        const rm = button('Ištrinti', {
          kind: 'danger small',
          symbol: 'trash',
          onclick: async () => {
            if (!(await confirmDialog('Ištrinti kategoriją?', `Ar tikrai šalinti „${c.name}“?`)))
              return;
            rm.disabled = true;
            try {
              await request('/categories/' + c.id, { method: 'DELETE' });
              showFlash('Kategorija ištrinta.', '#/categories');
            } catch (err) {
              showError(err);
              rm.disabled = false;
            }
          },
        });
        return el(
          'tr',
          {},
          el('td', {}, c.name),
          el('td', {}, pill(c.type)),
          el(
            'td',
            {},
            el(
              'div',
              { class: 'row-actions' },
              button('Redaguoti', {
                kind: 'secondary small',
                symbol: 'edit',
                onclick: () => edit(c),
              }),
              rm,
            ),
          ),
        );
      }),
    ),
  );
  return el(
    'div',
    {},
    pageHead('Kategorijos', 'Administruokite pajamų ir išlaidų kategorijas.'),
    el(
      'div',
      { class: 'detail-grid' },
      el(
        'section',
        { class: 'panel' },
        panelHead('Visos kategorijos', countLabel(cats.length, categoryWords)),
        cats.length
          ? el('div', { class: 'table-wrap', tabindex: '0' }, t)
          : empty('Kategorijų nėra', 'Pridėkite pirmą kategoriją.'),
      ),
      el(
        'section',
        { class: 'panel' },
        panelHead('Nauja kategorija', 'Sukurkite pajamų arba išlaidų kategoriją.'),
        form,
      ),
    ),
  );
}
