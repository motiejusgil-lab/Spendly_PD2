import { missing, invalid } from './errors.js';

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
  const row = db.prepare(`SELECT ${columns} ${joins} WHERE t.id = ?`).get(transactionId);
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

export function listTransactions(db, filter) {
  return db
    .prepare(`SELECT ${columns} ${joins} ${filter.where} ORDER BY t.date DESC, t.id DESC`)
    .all(...filter.params);
}
