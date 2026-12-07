import { Router } from 'express';
import {
  listTransactions,
  getTransaction,
  createTransaction,
  updateTransaction,
  deleteTransaction,
} from '../repository.js';

export function transactionsRouter(db) {
  const router = Router();

  router.get('/', (req, res) => {
    res.json({ data: listTransactions(db, req.user, req.query) });
  });

  router.get('/recent', (req, res) => {
    res.json({ data: listTransactions(db, req.user, {}, 5) });
  });

  router.post('/', (req, res) => {
    const row = createTransaction(db, req.body, req.user);
    res.status(201).json({ data: row });
  });

  router.get('/:id', (req, res) => {
    res.json({ data: getTransaction(db, req.params.id, req.user) });
  });

  router.patch('/:id', (req, res) => {
    const row = updateTransaction(db, req.params.id, req.body, req.user);
    res.json({ data: row });
  });

  router.delete('/:id', (req, res) => {
    deleteTransaction(db, req.params.id, req.user);
    res.status(204).end();
  });

  return router;
}
