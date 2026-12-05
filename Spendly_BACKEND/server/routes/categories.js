import { Router } from 'express';
import { listCategories } from '../repository.js';

export function categoriesRouter(db) {
  const router = Router();

  router.get('/', (req, res) => {
    res.json({ data: listCategories(db) });
  });

  return router;
}
