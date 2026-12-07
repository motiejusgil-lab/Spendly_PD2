import { HttpError, missing, invalid } from './errors.js';
import { id, categoryInput, transactionInput, transactionFilters } from './validation.js';

export function uniqueViolation(error) {
  return error.code === 'ERR_SQLITE_ERROR' && error.message.includes('UNIQUE constraint failed');
}

const joins = `FROM transactions t
  JOIN categories c ON c.id = t.category_id
  JOIN users u ON u.id = t.owner_id`;

const columns = `t.id, t.owner_id AS ownerId, u.name AS ownerName,
  t.category_id AS categoryId, c.name AS categoryName,
  t.title, t.description, t.amount_cents AS amountCents, t.type, t.date,
  t.created_at AS createdAt, t.updated_at AS updatedAt`;

export function getTransaction(db, transactionId, user) {
  const row = db.prepare(`SELECT ${columns} ${joins} WHERE t.id = ?`).get(id(transactionId));
  if (!row || (user.role !== 'admin' && row.ownerId !== user.id)) {
    throw missing();
  }
  return row;
}

export function checkCategory(db, categoryId, type) {
  const category = db.prepare('SELECT id, type FROM categories WHERE id = ?').get(categoryId);
  if (!category || category.type !== type) {
    throw invalid({ categoryId: 'Kategorija turi atitikti operacijos tipą.' });
  }
}

export function listCategories(db) {
  return db.prepare('SELECT id, name, type FROM categories ORDER BY type, name').all();
}

export function listTransactions(db, user, query = {}, limit = -1) {
  const { where, params } = transactionFilters(query, user);
  return db
    .prepare(`SELECT ${columns} ${joins} ${where} ORDER BY t.date DESC, t.id DESC LIMIT ?`)
    .all(...params, limit);
}

export function summary(db, user, query = {}) {
  const filter = transactionFilters(query, user);
  const { incomeCents, expenseCents, count } = db
    .prepare(
      `
    SELECT COALESCE(SUM(t.amount_cents) FILTER (WHERE t.type = 'income'), 0) AS incomeCents,
      COALESCE(SUM(t.amount_cents) FILTER (WHERE t.type = 'expense'), 0) AS expenseCents,
      COUNT(*) AS count
    ${joins} ${filter.where}
  `,
    )
    .get(...filter.params);
  return { incomeCents, expenseCents, balanceCents: incomeCents - expenseCents, count };
}

function getCategory(db, categoryId) {
  const row = db.prepare('SELECT id, name, type FROM categories WHERE id = ?').get(id(categoryId));
  if (!row) throw missing();
  return row;
}

function ensureCategoryUnused(db, categoryId) {
  if (db.prepare('SELECT 1 FROM transactions WHERE category_id = ? LIMIT 1').get(categoryId)) {
    throw new HttpError(409, 'CATEGORY_IN_USE', 'Kategorija naudojama operacijose.');
  }
}

function saveCategory(operation) {
  try {
    return operation();
  } catch (error) {
    if (uniqueViolation(error)) {
      throw new HttpError(409, 'CATEGORY_EXISTS', 'Tokia šio tipo kategorija jau yra.', {
        name: 'Pavadinimas jau naudojamas.',
      });
    }
    throw error;
  }
}

export function createCategory(db, body) {
  const value = categoryInput(body);
  const result = saveCategory(() =>
    db.prepare('INSERT INTO categories(name, type) VALUES(?, ?)').run(value.name, value.type),
  );
  return { id: Number(result.lastInsertRowid), ...value };
}

export function updateCategory(db, categoryId, body) {
  const row = getCategory(db, categoryId);
  const value = categoryInput(body);
  if (value.type !== row.type) ensureCategoryUnused(db, row.id);
  saveCategory(() =>
    db
      .prepare('UPDATE categories SET name = ?, type = ? WHERE id = ?')
      .run(value.name, value.type, row.id),
  );
  return { id: row.id, ...value };
}

export function deleteCategory(db, categoryId) {
  const row = getCategory(db, categoryId);
  ensureCategoryUnused(db, row.id);
  db.prepare('DELETE FROM categories WHERE id = ?').run(row.id);
}

export function createTransaction(db, body, user) {
  const input = transactionInput(body);
  checkCategory(db, input.categoryId, input.type);
  const now = new Date().toISOString();
  const result = db
    .prepare(
      `INSERT INTO transactions
    (owner_id, category_id, title, description, amount_cents, type, date, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      user.id,
      input.categoryId,
      input.title,
      input.description,
      input.amountCents,
      input.type,
      input.date,
      now,
      now,
    );
  return getTransaction(db, Number(result.lastInsertRowid), user);
}

export function updateTransaction(db, transactionId, body, user) {
  const row = getTransaction(db, transactionId, user);
  const input = transactionInput(body, true);
  const value = { ...row, ...input };
  checkCategory(db, value.categoryId, value.type);
  db.prepare(
    `UPDATE transactions SET title=?, description=?, amount_cents=?, type=?,
    category_id=?, date=?, updated_at=? WHERE id=?`,
  ).run(
    value.title,
    value.description,
    value.amountCents,
    value.type,
    value.categoryId,
    value.date,
    new Date().toISOString(),
    row.id,
  );
  return getTransaction(db, row.id, user);
}

export function deleteTransaction(db, transactionId, user) {
  const row = getTransaction(db, transactionId, user);
  db.prepare('DELETE FROM transactions WHERE id = ?').run(row.id);
}
