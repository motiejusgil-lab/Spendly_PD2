import { invalid } from './errors.js';

export const types = ['income', 'expense'];

export function objectBody(value, allowed, required = allowed) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw invalid({ body: 'Pateikite JSON objektą.' });
  }
  for (const key of Object.keys(value)) {
    if (!allowed.includes(key)) {
      throw invalid({ [key]: 'Neleistinas laukas.' });
    }
  }
  for (const key of required) {
    if (value[key] === undefined) {
      throw invalid({ [key]: 'Privalomas laukas.' });
    }
  }
}

export function text(value, field, min, max, trim = true) {
  if (typeof value !== 'string') {
    throw invalid({ [field]: 'Įveskite tekstą.' });
  }
  const result = trim ? value.trim() : value;
  const length = Array.from(result).length;
  if (length < min || length > max || result.includes('\u0000')) {
    throw invalid({ [field]: `Leistinas ilgis: ${min}–${max} simbolių.` });
  }
  return result;
}

export function email(value) {
  const address = text(value, 'email', 3, 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
    throw invalid({ email: 'Netinkamas el. paštas.' });
  }
  return address;
}

export function id(value, field = 'id') {
  if (
    !['string', 'number'].includes(typeof value) ||
    !/^[1-9]\d*$/.test(String(value)) ||
    !Number.isSafeInteger(Number(value))
  ) {
    throw invalid({ [field]: 'Tikimasi teigiamo sveikojo skaičiaus.' });
  }
  return Number(value);
}

export function choice(value, field, options) {
  if (!options.includes(value)) {
    throw invalid({ [field]: 'Neleistina reikšmė.' });
  }
  return value;
}


export function calendarDate(value, field = 'date') {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw invalid({ [field]: 'Naudokite YYYY-MM-DD.' });
  }
  const parsed = new Date(value + 'T00:00:00Z');
  if (
    value < '0001-01-01' ||
    Number.isNaN(parsed.getTime()) ||
    parsed.toISOString().slice(0, 10) !== value
  ) {
    throw invalid({ [field]: 'Netinka data.' });
  }
  return value;
}

export function transactionInput(body, partial = false) {
  const fields = ['title', 'description', 'type', 'categoryId', 'amountCents', 'date'];
  objectBody(body, fields, partial ? [] : fields);
  if (Object.keys(body).length === 0) {
    throw invalid({ body: 'Nurodykite ką keisti.' });
  }
  const input = {};
  if (body.title !== undefined) input.title = text(body.title, 'title', 2, 120);
  if (body.description !== undefined)
    input.description = text(body.description, 'description', 0, 2000);
  if (body.type !== undefined) input.type = choice(body.type, 'type', types);
  if (body.categoryId !== undefined) input.categoryId = id(body.categoryId, 'categoryId');
  if (body.date !== undefined) input.date = calendarDate(body.date);
  if (body.amountCents !== undefined) {
    if (
      !Number.isInteger(body.amountCents) ||
      body.amountCents < 1 ||
      body.amountCents > 999999999
    ) {
      throw invalid({ amountCents: 'Suma turi būti nuo 1 iki 999999999 centų.' });
    }
    input.amountCents = body.amountCents;
  }
  return input;
}

export function categoryInput(body) {
  objectBody(body, ['name', 'type']);
  return {
    name: text(body.name, 'name', 2, 60),
    type: choice(body.type, 'type', types),
  };
}

export function transactionFilters(query, user) {
  objectBody(query, ['q', 'categoryId', 'type', 'from', 'to'], []);
  const conditions = [];
  const params = [];
  if (user.role !== 'admin') {
    conditions.push('t.owner_id = ?');
    params.push(user.id);
  }
  if (query.q !== undefined) {
    const search = text(query.q, 'q', 0, 120);
    conditions.push(
      "instr(fold_text(t.title || ' ' || t.description || ' ' || c.name), fold_text(?)) > 0",
    );
    params.push(search);
  }
  if (query.categoryId !== undefined) {
    conditions.push('c.id = ?');
    params.push(id(query.categoryId, 'categoryId'));
  }
  if (query.type !== undefined) {
    conditions.push('t.type = ?');
    params.push(choice(query.type, 'type', types));
  }
  if (query.from !== undefined) {
    conditions.push('t.date >= ?');
    params.push(calendarDate(query.from, 'from'));
  }
  if (query.to !== undefined) {
    conditions.push('t.date <= ?');
    params.push(calendarDate(query.to, 'to'));
  }
  if (query.from && query.to && query.from > query.to) {
    throw invalid({ to: 'Pabaiga negali būti ankstesnė už pradžią.' });
  }
  return { where: conditions.length ? 'WHERE ' + conditions.join(' AND ') : '', params };
}
