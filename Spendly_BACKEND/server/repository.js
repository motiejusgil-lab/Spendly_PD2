
import { missing, invalid } from './errors.js';
import { id, transactionInput } from './validation.js';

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
    throw invalid({ categoryId: 'Pasirinkite kategoriją pagal operaciją' });
  }
}

export function listCategories(db) {
  return db.prepare('SELECT id, name, type FROM categories ORDER BY type, name').all();
}


export function listTransactions(db, user) {
  if (user.role === 'admin') {
    return db.prepare(`SELECT ${columns} ${joins} ORDER BY t.date DESC, t.id DESC`).all();
  }
  return db.prepare(`SELECT ${columns} ${joins} WHERE t.owner_id = ? ORDER BY t.date DESC, t.id DESC`)
    .all(user.id);
}

export function createTransaction(db, body, user) {
  const input = transactionInput(body);
  checkCategory(db, input.categoryId, input.type);
  const now = new Date().toISOString();
  const result = db.prepare(`INSERT INTO transactions
    (owner_id, category_id, title, description, amount_cents, type, date, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(user.id, input.categoryId, input.title, input.description,
      input.amountCents, input.type, input.date, now, now);
  return getTransaction(db, Number(result.lastInsertRowid), user);
}


export function updateTransaction(db, transactionId, body, user) {
  const row = getTransaction(db, transactionId, user);
  const input = transactionInput(body, true);
  const value = { ...row, ...input };
  checkCategory(db, value.categoryId, value.type);
  db.prepare(`UPDATE transactions SET title=?, description=?, amount_cents=?, type=?,
    category_id=?, date=?, updated_at=? WHERE id=?`)
    .run(value.title, value.description, value.amountCents, value.type,
      value.categoryId, value.date, new Date().toISOString(), row.id);
  return getTransaction(db, row.id, user);  
}

export function deleteTransaction(db, transactionId, user) {
  const row = getTransaction(db, transactionId, user);
  db.prepare('DELETE FROM transactions WHERE id = ?').run(row.id);
}

