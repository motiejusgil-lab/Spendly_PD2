import { Router } from 'express';
import { createCategory, deleteCategory, listCategories, updateCategory } from '../repository.js';
import { requireAdmin } from '../security.js';

export function categoriesRouter(db) {
  const router = Router();

  router.get('/', (req, res) => {
    res.json({ data: listCategories(db) });
  });

  router.post('/', requireAdmin, (req, res) => {
    res.status(201).json({ data: createCategory(db, req.body) });
  });

  router.patch('/:id', requireAdmin, (req, res) => {
    res.json({ data: updateCategory(db, req.params.id, req.body) });
  });

  router.delete('/:id', requireAdmin, (req, res) => {
    deleteCategory(db, req.params.id);
    res.status(204).end();
  });

  return router;
}
