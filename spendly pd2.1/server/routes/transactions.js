import { Router } from 'express';
import { id, transactionInput, transactionFilters } from '../validation.js';
import { getTransaction, checkCategory, listTransactions } from '../repository.js';

export function transactionsRouter(db) {
  const router = Router();

  router.get('/', (req, res) => {
    const filter = transactionFilters({}, req.user);
    res.json({ data: listTransactions(db, filter) });
  });

  router.post('/', (req, res) => {
    const input = transactionInput(req.body);
    checkCategory(db, input.categoryId, input.type);
    const now = new Date().toISOString();
    const result = db
      .prepare(
        `INSERT INTO transactions
      (owner_id, category_id, title, description, amount_cents, type, date, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        req.user.id,
        input.categoryId,
        input.title,
        input.description,
        input.amountCents,
        input.type,
        input.date,
        now,
        now,
      );
    const row = getTransaction(db, Number(result.lastInsertRowid), req.user);
    res.status(201).json({ data: row });
  });

  router.get('/:id', (req, res) => {
    const row = getTransaction(db, id(req.params.id), req.user);
    res.json({ data: row });
  });

  router.patch('/:id', (req, res) => {
    const row = getTransaction(db, id(req.params.id), req.user);
    const input = transactionInput(req.body, true);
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
    res.json({ data: getTransaction(db, row.id, req.user) });
  });

  router.delete('/:id', (req, res) => {
    const row = getTransaction(db, id(req.params.id), req.user);
    db.prepare('DELETE FROM transactions WHERE id = ?').run(row.id);
    res.status(204).end();
  });

  return router;
}
