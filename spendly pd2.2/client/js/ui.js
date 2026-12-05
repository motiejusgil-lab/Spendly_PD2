export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === undefined || value === null || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key.startsWith('on') && typeof value === 'function')
      node.addEventListener(key.slice(2), value);
    else if (key === 'value') node.value = value;
    else node.setAttribute(key, value === true ? '' : String(value));
  }
  for (const child of children.flat(Infinity))
    if (child !== null && child !== undefined && child !== false)
      node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  return node;
}
const paths = {
  logo: 'M3 7h15a3 3 0 0 1 3 3v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7zm0 0V6a2 2 0 0 1 2-2h12v3m4 5h-5a2 2 0 0 0 0 4h5',
  home: 'M3 10.5 12 3l9 7.5V21h-6v-7H9v7H3z',
  list: 'M4 6h16M4 12h16M4 18h16',
  tag: 'M3 4h9l9 9-8 8-10-10zM7 8h.01',
  plus: 'M12 5v14M5 12h14',
  moon: 'M20 15a9 9 0 0 1-11-11 9 9 0 1 0 11 11z',
  sun: 'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2m0-14-2 2M7 17l-2 2M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
  logout: 'M10 4H4v16h6m4-12 4 4-4 4m-6-4h10',
  up: 'M7 17 17 7M7 7h10v10',
  down: 'M7 7l10 10M7 17h10V7',
  wallet: 'M3 6h18v14H3zm0 0 14-3v3m4 5h-6v4h6',
  arrow: 'M5 12h14m-6-6 6 6-6 6',
  back: 'M19 12H5m6-6-6 6 6 6',
  edit: 'm4 16 12-12 4 4-12 12H4z',
  trash: 'M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5',
  print: 'M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6z',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm5 12 5 5',
  menu: 'M4 6h16M4 12h16M4 18h16',
  file: 'M5 3h9l5 5v13H5zm9 0v6h5',
  close: 'M6 6l12 12M6 18 18 6',
  check: 'm4 12 5 5L20 6',
  info: 'M12 10v7m0-11h.01M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z',
  chevron: 'm9 6 6 6-6 6',
  calendar: 'M4 5h16v16H4zm0 5h16M8 3v4m8-4v4',
  shield: 'M12 3 3 7v5c0 5 5 8 9 10 4-2 9-5 9-10V7z',
  user: 'M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm-8 18v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2z',
};
export function icon(name, cls = '') {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  for (const [k, v] of Object.entries({
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': '1.7',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    'aria-hidden': 'true',
    class: 'icon ' + cls,
  }))
    svg.setAttribute(k, v);
  const p = document.createElementNS(svg.namespaceURI, 'path');
  p.setAttribute('d', paths[name] || paths.info);
  svg.append(p);
  return svg;
}
export function button(text, { kind = 'secondary', symbol, ...attrs } = {}) {
  return el(
    'button',
    { type: 'button', class: 'btn ' + kind, ...attrs },
    symbol && icon(symbol),
    text,
  );
}

export function link(text, href, { kind = 'secondary', symbol, ...attrs } = {}) {
  return el('a', { href, class: 'btn ' + kind, ...attrs }, symbol && icon(symbol), text);
}
let seq = 0;
export function field(name, label, options = {}) {
  const { choices, value = '', help, multiline, ...attrs } = options;
  const id = 'field-' + ++seq;
  let input;
  if (choices) {
    input = el(
      'select',
      { id, name, ...attrs },
      choices.map((c) => el('option', { value: c.value }, c.label)),
    );
    input.value = String(value);
  } else if (multiline) input = el('textarea', { id, name, rows: 4, ...attrs }, value);
  else input = el('input', { id, name, value, ...attrs });
  input.setAttribute('aria-describedby', id + '-error' + (help ? ' ' + id + '-help' : ''));
  const error = el('small', { id: id + '-error', class: 'field-error', 'data-error': name });
  input.addEventListener('invalid', () => {
    error.textContent = input.validationMessage;
    input.setAttribute('aria-invalid', 'true');
  });
  input.addEventListener('input', () => {
    error.textContent = '';
    input.removeAttribute('aria-invalid');
  });
  return el(
    'div',
    { class: 'field' },
    el('label', { for: id }, label),
    input,
    help && el('small', { id: id + '-help', class: 'muted' }, help),
    error,
  );
}
export function formErrors(form, err) {
  form.querySelectorAll('[data-error]').forEach((n) => (n.textContent = ''));
  form.querySelectorAll('[aria-invalid]').forEach((n) => n.removeAttribute('aria-invalid'));
  const box = form.querySelector('.form-message');
  if (box) {
    box.textContent = err?.message || '';
    box.hidden = !err;
  }
  let first;
  for (const [name, message] of Object.entries(err?.fieldErrors || {})) {
    const node = [...form.querySelectorAll('[data-error]')].find((n) => n.dataset.error === name);
    const input = form.elements.namedItem(name);
    if (node) node.textContent = Array.isArray(message) ? message.join(' ') : String(message);
    if (input?.setAttribute) {
      input.setAttribute('aria-invalid', 'true');
      first ||= input;
    }
  }
  if (first) first.focus();
  else if (err && box) box.focus();
}
export function formMessage() {
  return el('div', {
    class: 'form-message notice error',
    role: 'alert',
    tabindex: '-1',
    hidden: true,
  });
}
export function busy(form, active) {
  form.querySelectorAll('button[type="submit"]').forEach((b) => (b.disabled = active));
  form.setAttribute('aria-busy', String(active));
}
export function empty(title, description, action) {
  return el(
    'div',
    { class: 'empty' },
    el('span', { class: 'empty-icon' }, icon('wallet')),
    el('h3', {}, title),
    el('p', {}, description),
    action,
  );
}

export const eur = (value) =>
  new Intl.NumberFormat('lt-LT', { style: 'currency', currency: 'EUR' }).format(
    Number(value || 0) / 100,
  );
export function date(value) {
  if (!value) return '—';
  const d = new Date(value.length === 10 ? value + 'T12:00:00Z' : value);
  return Number.isNaN(+d)
    ? '—'
    : new Intl.DateTimeFormat('lt-LT', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        timeZone: 'Europe/Vilnius',
      }).format(d);
}
export function today() {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Europe/Vilnius',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}
export function typeLabel(type) {
  return type === 'income' ? 'Pajamos' : 'Išlaidos';
}
export function pill(type) {
  return el(
    'span',
    { class: 'pill ' + (type === 'income' ? 'positive' : 'negative') },
    icon(type === 'income' ? 'down' : 'up'),
    typeLabel(type),
  );
}
export function confirmDialog(title, message, actionLabel = 'Ištrinti') {
  return new Promise((resolve) => {
    const d = el('dialog', { class: 'confirm' }, el('h2', {}, title), el('p', {}, message));
    const cancel = button('Atšaukti', { onclick: () => d.close('no') });
    const ok = button(actionLabel, { kind: 'danger', onclick: () => d.close('yes') });
    d.append(el('div', { class: 'actions right' }, cancel, ok));
    document.body.append(d);
    d.addEventListener(
      'close',
      () => {
        const result = d.returnValue === 'yes';
        d.remove();
        resolve(result);
      },
      { once: true },
    );
    d.showModal();
    cancel.focus();
  });
}
