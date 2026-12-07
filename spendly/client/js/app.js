import { request, ApiError } from './api.js';
import { el, icon, button, link, field, formErrors, formMessage, busy, empty } from './ui.js';
import { CONFIG } from './config.js';
import { dashboard } from './views/dashboard.js';
import { transactions, transactionForm, transactionDetail } from './views/transactions.js';
import { categories } from './views/categories.js';
import { reports } from './views/reports.js';

const app = document.querySelector('#app');
let user = null;
let ready = false;
let generation = 0;
let flash = '';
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
    showFlash('Atsijungėte.', '#/login');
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
    navItem('Ataskaitos', '#/reports', 'file', path),
    user.role === 'admin' && navItem('Kategorijos', '#/categories', 'tag', path),
  );
  const sidebar = el(
    'aside',
    { class: 'sidebar', id: 'sidebar' },
    brand(),
    nav,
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
  let menuOpen = false;
  function setMenu(open) {
    menuOpen = open;
    sidebar.classList.toggle('open', open);
    overlay.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    if (open) sidebar.querySelector('a').focus();
    else toggle.focus();
  }
  toggle.addEventListener('click', () => setMenu(!menuOpen));
  overlay.addEventListener('click', () => setMenu(false));
  sidebar.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menuOpen) setMenu(false);
  });
  const main = el(
    'main',
    { id: 'content', class: 'main', tabindex: '-1' },
    el('div', { id: 'notice', class: 'notice-area' }),
    el('div', { id: 'view' }, el('p', { class: 'loading', role: 'status' }, 'Įkeliama…')),
  );
  return el(
    'div',
    { class: 'shell' },
    sidebar,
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
        el('h1', {}, 'Pajamų ir išlaidų apskaita'),
        el(
          'p',
          {},
          'Registruokite operacijas, grupuokite jas pagal kategoriją ir peržiūrėkite pasirinkto laikotarpio likutį.',
        ),
        el(
          'div',
          { class: 'actions' },
          user
            ? link('Atidaryti apžvalgą', '#/dashboard', { kind: 'primary' })
            : [
                link('Sukurti paskyrą', '#/register', { kind: 'primary' }),
                link('Prisijungti', '#/login'),
              ],
        ),
      ),
      el(
        'div',
        { class: 'hero-card', role: 'group', 'aria-label': 'Pavyzdinė mėnesio apžvalga' },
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
      ),
    ),
    el(
      'section',
      { class: 'features', 'aria-label': 'Funkcijos' },
      [
        ['wallet', 'Operacijos', 'Prie įrašo pridėkite datą, sumą ir pastabą.'],
        ['search', 'Paieška', 'Atrinkite įrašus pagal laikotarpį, tipą arba kategoriją.'],
        ['file', 'Ataskaitos', 'Atsisiųskite CSV arba atsispausdinkite suvestinę.'],
      ].map(([symbol, title, description]) =>
        el(
          'article',
          { class: 'panel' },
          el('span', { class: 'metric-icon' }, icon(symbol)),
          el('h2', {}, title),
          el('p', {}, description),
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
        showFlash('Prisijungėte.', '#/dashboard');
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

const viewActions = { showError, showFlash };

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
    if (path === '/dashboard') page = await dashboard(user);
    else if (path === '/transactions') page = await transactions(user, navigate);
    else if (path === '/transactions/new') page = await transactionForm(null, viewActions);
    else if (/^\/transactions\/\d+\/edit$/.test(path))
      page = await transactionForm(path.split('/')[2], viewActions);
    else if (/^\/transactions\/\d+$/.test(path))
      page = await transactionDetail(path.split('/')[2], user, viewActions);
    else if (path === '/categories') page = await categories(user, viewActions);
    else if (path === '/reports') page = await reports(user, navigate);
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
