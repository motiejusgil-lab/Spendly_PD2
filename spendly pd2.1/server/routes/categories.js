import { Router } from 'express';

export function categoriesRouter(db) {
  const router = Router();

  router.get('/', (req, res) => {
    const categories = db
      .prepare('SELECT id, name, type FROM categories ORDER BY type, name, id')
      .all();
    res.json({ data: categories });
  });

  return router;
}
