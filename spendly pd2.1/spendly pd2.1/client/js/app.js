import { request, csrf, ApiError } from './api.js';
import {
  el,
  icon,
  button,
  link,
  field,
  formErrors,
  formMessage,
  busy,
  empty,
  eur,
  date,
  today,
  typeLabel,
  pill,
  confirmDialog,
} from './ui.js';
import { CONFIG } from './config.js';

const app = document.querySelector('#app');
let user = null,
  ready = false,
  generation = 0,
  flash = '',
  menuOpen = false;
const types = [
  { value: '', label: 'Visi tipai' },
  { value: 'expense', label: 'Išlaidos' },
  { value: 'income', label: 'Pajamos' },
];
const contactEmail = CONFIG.contactEmail;
function getTheme() {
  return document.cookie
    .split(';')
    .map((x) => x.trim())
    .find((x) => x.startsWith('theme='))
    ?.split('=')[1] === 'dark'
    ? 'dark'
    : 'light';
}
function toggleTheme() {
  const theme = getTheme() === 'dark' ? 'light' : 'dark';
  document.cookie = `theme=${theme}; Max-Age=${CONFIG.themeCookieDays * 86400}; Path=/; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`;
  document.documentElement.dataset.theme = theme;
  document.querySelectorAll('[data-theme-button]').forEach((n) => {
    n.replaceChildren(
      icon(theme === 'dark' ? 'sun' : 'moon'),
      el('span', { class: 'sr-only' }, theme === 'dark' ? 'Šviesi tema' : 'Tamsi tema'),
    );
    n.setAttribute('aria-label', theme === 'dark' ? 'Šviesi tema' : 'Tamsi tema');
  });
}
document.documentElement.dataset.theme = getTheme();
function themeButton() {
  const t = getTheme();
  return button('', {
    kind: 'ghost icon-only',
    symbol: t === 'dark' ? 'sun' : 'moon',
    'data-theme-button': '',
    'aria-label': t === 'dark' ? 'Šviesi tema' : 'Tamsi tema',
    onclick: toggleTheme,
  });
}
function brand() {
  return el(
    'a',
    { href: user ? '#/dashboard' : '#/', class: 'brand' },
    el('span', { class: 'brand-mark' }, icon('logo')),
    'Spendly',
  );
}
function footer() {
  return el(
    'footer',
    { class: 'footer' },
    '© 2026 Spendly · Komanda „Vaiduokliai“ · Augustas Sakalauskas, Motiejus Gilys',
    contactEmail
      ? el('span', {}, ' · ', el('a', { href: 'mailto:' + contactEmail }, contactEmail))
      : null,
    el(
      'p',
      { class: 'cookie-info' },
      'Slapukas „theme“ 30 dienų įsimena tik pasirinktą šviesią arba tamsią temą.',
    ),
  );
}
function navigate(route) {
  if (location.hash === route) {
    render();
    return;
  }
  location.hash = route;
}

document.querySelector('.skip')?.addEventListener('click', (event) => {
  event.preventDefault();
  document.querySelector('#content')?.focus();
});
function announce(text) {
  document.querySelector('#announcer').textContent = text;
}
function showFlash(text, route) {
  flash = text;
  navigate(route);
}
function notice(text, error = false) {
  return el(
    'div',
    { class: 'notice ' + (error ? 'error' : 'success'), role: error ? 'alert' : 'status' },
    text,
  );
}
function pageHead(title, desc, action) {
  return el(
    'div',
    { class: 'page-head' },
    el(
      'div',
      {},
      el('div', { class: 'eyebrow' }, 'Asmeniniai finansai'),
      el('h1', {}, title),
      desc && el('p', {}, desc),
    ),
    action,
  );
}
function panelHead(title, desc, action) {
  return el(
    'div',
    { class: 'panel-head' },
    el('div', {}, el('h2', {}, title), desc && el('p', {}, desc)),
    action,
  );
}
function navItem(label, url, symbol, path) {
  return el(
    'a',
    {
      href: url,
      'aria-current':
        path === url.slice(1) || (url === '#/transactions' && path.startsWith('/transactions/'))
          ? 'page'
          : null,
    },
    icon(symbol),
    label,
  );
}
let loggingOut = false;
async function logout() {
  if (loggingOut) return;
  loggingOut = true;
  try {
    await request('/auth/logout', { method: 'POST' });
    user = null;
    await csrf().catch(() => {});
    showFlash('Sėkmingai atsijungėte.', '#/login');
  } catch (e) {
    if (e.status === 401) {
      user = null;
      navigate('#/login');
    } else showError(e);
  } finally {
    loggingOut = false;
  }
}
function publicShell(main) {
  return el(
    'div',
    { class: 'public' },
    el(
      'header',
      { class: 'public-header' },
      brand(),
      el(
        'nav',
        { class: 'actions', 'aria-label': 'Vieša navigacija' },
        themeButton(),
        user
          ? link('Mano finansai', '#/dashboard', { kind: 'primary' })
          : [
              link('Prisijungti', '#/login', { kind: 'ghost' }),
              link('Registruotis', '#/register', { kind: 'primary' }),
            ],
      ),
    ),
    main,
    footer(),
  );
}
function shell(path) {
  const nav = el(
    'nav',
    { class: 'nav-items', 'aria-label': 'Pagrindinė navigacija' },
    navItem('Apžvalga', '#/dashboard', 'home', path),
    navItem('Operacijos', '#/transactions', 'list', path),
  );
  const side = el(
    'aside',
    { class: 'sidebar', id: 'sidebar' },
    brand(),
    el('div', {}, el('p', { class: 'eyebrow' }, 'Darbo sritis'), nav),
    el(
      'div',
      { class: 'sidebar-end' },
      el(
        'div',
        { class: 'side-info' },
        icon('shield'),
        el('strong', {}, 'Jūsų finansai'),
        user.role === 'admin' ? 'Administratoriaus prieiga' : 'Matote tik savo operacijas.',
      ),
      button('Atsijungti', { symbol: 'logout', onclick: logout }),
    ),
  );
  const overlay = el('button', {
    class: 'menu-overlay',
    'aria-label': 'Uždaryti meniu',
    tabindex: '-1',
  });
  const toggle = button('', {
    kind: 'ghost icon-only mobile-toggle',
    symbol: 'menu',
    'aria-label': 'Atidaryti meniu',
    'aria-expanded': 'false',
    'aria-controls': 'sidebar',
  });
  function setMenu(v) {
    menuOpen = v;
    side.classList.toggle('open', v);
    overlay.classList.toggle('open', v);
    toggle.setAttribute('aria-expanded', String(v));
    if (v) side.querySelector('a').focus();
    else toggle.focus();
  }
  toggle.addEventListener('click', () => setMenu(!menuOpen));
  overlay.addEventListener('click', () => setMenu(false));
  side.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') setMenu(false);
  });
  menuOpen = false;
  const main = el(
    'main',
    { id: 'content', class: 'main', tabindex: '-1' },
    el('div', { id: 'notice', class: 'notice-area' }),
    el('div', { id: 'view' }, el('p', { class: 'loading', role: 'status' }, 'Įkeliama…')),
  );
  return el(
    'div',
    { class: 'shell' },
    side,
    overlay,
    el(
      'div',
      { class: 'workspace' },
      el(
        'header',
        { class: 'topbar' },
        el('div', { class: 'topbar-label' }, toggle, el('span', {}, 'Finansų valdymas')),
        el(
          'div',
          { class: 'actions' },
          themeButton(),
          el(
            'div',
            { class: 'profile' },
            el(
              'div',
              { class: 'avatar', 'aria-hidden': 'true' },
              String(user.name || '?')
                .slice(0, 1)
                .toUpperCase(),
            ),
            el(
              'div',
              { class: 'profile-text' },
              el('strong', {}, user.name),
              el('small', {}, user.role === 'admin' ? 'Administratorius' : 'Naudotojas'),
            ),
          ),
        ),
      ),
      main,
      footer(),
    ),
  );
}
function showError(error, target = document.querySelector('#notice')) {
  if (error.status === 401 && user) {
    user = null;
    flash = 'Sesija baigėsi. Prisijunkite iš naujo.';
    navigate('#/login');
    return;
  }
  if (target) target.replaceChildren(notice(error.message || 'Įvyko klaida.', true));
}
function showNotice(text) {
  const n = document.querySelector('#notice');
  if (n) n.replaceChildren(notice(text));
  announce(text);
}
function landing() {
  return el(
    'main',
    { id: 'content', class: 'public-main', tabindex: '-1' },
    el(
      'section',
      { class: 'hero' },
      el(
        'div',
        {},
        el('p', { class: 'eyebrow' }, 'Paprastas finansų valdymas'),
        el('h1', {}, 'Valdykite pinigus. ', el('em', {}, 'Gyvenkite ramiau.')),
        el(
          'p',
          {},
          'Visos pajamos ir išlaidos vienoje vietoje. Supraskite, kur keliauja jūsų pinigai, sekite savo likutį ir kurkite mėnesio ataskaitas.',
        ),
        el(
          'div',
          { class: 'actions' },
          link('Pradėti nemokamai', '#/register', { kind: 'primary', symbol: 'arrow' }),
          link('Prisijungti', '#/login'),
        ),
      ),
      el(
        'div',
        { class: 'hero-card', 'aria-label': 'Pavyzdinė finansų apžvalga' },
        el('p', { class: 'eyebrow' }, 'Pavyzdinė mėnesio apžvalga'),
        el('small', {}, 'Likutis'),
        el('h2', {}, '1 245,80 €'),
        el(
          'div',
          { class: 'hero-line' },
          el('span', {}, icon('down'), ' Pajamos'),
          el('strong', {}, '+1 850,00 €'),
        ),
        el(
          'div',
          { class: 'hero-line' },
          el('span', {}, icon('up'), ' Išlaidos'),
          el('strong', {}, '−604,20 €'),
        ),
        el('small', {}, 'Iliustracinės reikšmės.'),
      ),
    ),
    el(
      'section',
      { class: 'features', 'aria-label': 'Funkcijos' },
      [
        [
          'wallet',
          'Visos operacijos',
          'Registruokite pajamas bei išlaidas ir priskirkite kategorijas.',
        ],
        ['wallet', 'Aiškūs įrašai', 'Peržiūrėkite ir redaguokite išsaugotus įrašus.'],
        ['file', 'Išsaugoti duomenys', 'Įrašai saugomi SQLite duomenų bazėje.'],
      ].map(([i, t, d]) =>
        el(
          'article',
          { class: 'panel' },
          el('span', { class: 'metric-icon' }, icon(i)),
          el('h2', {}, t),
          el('p', {}, d),
        ),
      ),
    ),
  );
}
function authPage(register) {
  const title = register ? 'Sukurti paskyrą' : 'Prisijungti';
  const form = el(
    'form',
    { class: 'form-stack' },
    formMessage(),
    register &&
      field('name', 'Vardas', {
        required: true,
        minlength: 2,
        maxlength: 80,
        autocomplete: 'name',
      }),
    field('email', 'El. paštas', {
      type: 'email',
      required: true,
      maxlength: 254,
      autocomplete: 'email',
      placeholder: 'vardas@pastas.lt',
    }),
    field('password', 'Slaptažodis', {
      type: 'password',
      required: true,
      minlength: register ? 12 : undefined,
      maxlength: 128,
      autocomplete: register ? 'new-password' : 'current-password',
      help: register ? 'Bent 12 simbolių.' : undefined,
    }),
    button(title, { kind: 'primary', type: 'submit' }),
  );
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (form.getAttribute('aria-busy') === 'true') return;
    formErrors(form, null);
    busy(form, true);
    const data = Object.fromEntries(new FormData(form));
    try {
      if (register) {
        await request('/auth/register', { method: 'POST', body: data });
        showFlash('Paskyra sukurta. Dabar prisijunkite.', '#/login');
      } else {
        user = (await request('/auth/login', { method: 'POST', body: data })).data;
        await csrf().catch(() => {});
        showFlash('Sėkmingai prisijungėte.', '#/dashboard');
      }
    } catch (err) {
      formErrors(form, err);
      form.elements.password.value = '';
    } finally {
      busy(form, false);
    }
  });
  const box = el(
    'section',
    { class: 'panel auth-box' },
    el('h1', {}, title),
    el(
      'p',
      {},
      register
        ? 'Pradėkite sekti savo asmeninius finansus.'
        : 'Sveiki sugrįžę! Įveskite paskyros duomenis.',
    ),
    flash && notice(flash),
    form,
    el(
      'p',
      { class: 'switch' },
      register ? 'Jau turite paskyrą? ' : 'Dar neturite paskyros? ',
      el(
        'a',
        { href: register ? '#/login' : '#/register' },
        register ? 'Prisijunkite' : 'Registruokitės',
      ),
    ),
  );
  flash = '';
  return el('main', { id: 'content', class: 'public-main', tabindex: '-1' }, box);
}
const catOptions = (categories, all = true) => [
  { value: '', label: all ? 'Visos kategorijos' : 'Pasirinkite kategoriją' },
  ...categories.map((c) => ({
    value: c.id,
    label: c.name + (all ? ' · ' + typeLabel(c.type) : ''),
  })),
];
function amount(row) {
  return el(
    'span',
    { class: row.type === 'income' ? 'positive-text' : 'negative-text' },
    (row.type === 'income' ? '+' : '−') + eur(row.amountCents),
  );
}
function table(rows, { report = false, compact = false } = {}) {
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
      tabindex: '0',
      'aria-label': 'Operacijų lentelė, prireikus slinkite horizontaliai',
    },
    t,
  );
}
async function dashboard() {
  const rows = (await request('/transactions')).data.slice(0, 5);
  return el(
    'div',
    {},
    pageHead(
      `Sveiki, ${user.name}!`,
      'Peržiūrėkite naujausias operacijas.',
      link('Nauja operacija', '#/transactions/new', { kind: 'primary', symbol: 'plus' }),
    ),
    el(
      'section',
      { class: 'panel' },
      panelHead(
        'Naujausios operacijos',
        'Iki penkių įrašų',
        link('Visos operacijos', '#/transactions'),
      ),
      rows.length
        ? table(rows, { compact: true })
        : empty('Operacijų nėra', 'Pridėkite pirmą įrašą.'),
    ),
  );
}

async function transactions() {
  const rows = (await request('/transactions')).data;
  return el(
    'div',
    {},
    pageHead(
      'Operacijos',
      'Tvarkykite išsaugotas pajamas ir išlaidas.',
      link('Nauja operacija', '#/transactions/new', { kind: 'primary', symbol: 'plus' }),
    ),
    el(
      'section',
      { class: 'panel' },
      panelHead('Operacijų sąrašas', `${rows.length} įrašų`),
      rows.length ? table(rows) : empty('Operacijų nėra', 'Pridėkite pirmą įrašą.'),
    ),
  );
}

function parseCents(value) {
  const v = value.trim().replace(',', '.');
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(v)) return NaN;
  const [a, b = ''] = v.split('.');
  return Number(a) * 100 + Number(b.padEnd(2, '0'));
}
async function transactionForm(id) {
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
      field('type', 'Operacijos tipas', { choices: types.slice(1), value: kind, required: true }),
      field('categoryId', 'Kategorija', {
        choices: catOptions(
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
      ...catOptions(list, false).map((c) => el('option', { value: c.value }, c.label)),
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
async function transactionDetail(id) {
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
async function render() {
  if (!ready) return;
  const id = ++generation;
  const path = (location.hash.slice(1) || '/').split('?')[0];
  const isPublic = ['/', '/login', '/register'].includes(path);
  if (!isPublic && !user) {
    flash = flash || 'Norėdami tęsti, prisijunkite.';
    navigate('#/login');
    return;
  }
  if (user && ['/login', '/register'].includes(path)) {
    navigate('#/dashboard');
    return;
  }
  if (isPublic) {
    app.replaceChildren(publicShell(path === '/' ? landing() : authPage(path === '/register')));
    document.title = 'Spendly – asmeniniai finansai';
    return;
  }
  app.replaceChildren(shell(path));
  const view = document.querySelector('#view');
  if (flash) {
    showNotice(flash);
    flash = '';
  }
  try {
    let page;
    if (path === '/dashboard') page = await dashboard();
    else if (path === '/transactions') page = await transactions();
    else if (path === '/transactions/new') page = await transactionForm();
    else if (/^\/transactions\/\d+\/edit$/.test(path))
      page = await transactionForm(path.split('/')[2]);
    else if (/^\/transactions\/\d+$/.test(path)) page = await transactionDetail(path.split('/')[2]);
    else throw new ApiError('Puslapis nerastas.', 404);
    if (id !== generation) return;
    view.replaceChildren(page);
    document.title = (page.querySelector('h1')?.textContent || 'Finansai') + ' – Spendly';
  } catch (err) {
    if (id !== generation) return;
    if (err.status === 401) {
      showError(err);
      return;
    }
    view.replaceChildren(
      el(
        'section',
        { class: 'panel' },
        empty(
          'Nepavyko atidaryti puslapio',
          err.message,
          el(
            'div',
            { class: 'actions' },
            button('Bandyti dar kartą', { onclick: render }),
            link('Į apžvalgą', '#/dashboard'),
          ),
        ),
      ),
    );
  }
  if (id === generation) {
    document.querySelector('#content')?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}
window.addEventListener('hashchange', render);
(async () => {
  try {
    user = (await request('/auth/me')).data;
  } catch (e) {
    if (e.status !== 401) flash = 'Serveris neprieinamas. Galite bandyti prisijungti vėliau.';
  } finally {
    ready = true;
    if (!location.hash && user) navigate('#/dashboard');
    else render();
  }
})();
