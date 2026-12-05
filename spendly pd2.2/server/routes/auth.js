import { randomBytes } from 'node:crypto';
import { Router } from 'express';
import { HttpError } from '../errors.js';
import { objectBody, text, email } from '../validation.js';
import { hashPassword, verifyPassword } from '../passwords.js';
import { requireUser } from '../security.js';
import { uniqueViolation } from '../repository.js';

export function authRouter(db) {
  const router = Router();

  router.get('/csrf', (req, res) => {
    if (!req.session.csrfToken) {
      req.session.csrfToken = randomBytes(32).toString('hex');
    }
    res.json({ data: { csrfToken: req.session.csrfToken } });
  });

  router.get('/me', requireUser, (req, res) => {
    res.json({ data: req.user });
  });

  router.post('/register', async (req, res) => {
    objectBody(req.body, ['name', 'email', 'password']);
    const name = text(req.body.name, 'name', 2, 80);
    const address = email(req.body.email);
    const password = text(req.body.password, 'password', 12, 128, false);
    const passwordHash = await hashPassword(password);
    let result;
    try {
      result = db
        .prepare(
          `
        INSERT INTO users(name, email, password_hash, role, created_at)
        VALUES(?, ?, ?, 'user', ?)
      `,
        )
        .run(name, address, passwordHash, new Date().toISOString());
    } catch (error) {
      if (uniqueViolation(error)) {
        throw new HttpError(409, 'EMAIL_EXISTS', 'Toks el. paštas jau užregistruotas.', {
          email: 'Pasirinkite kitą el. paštą.',
        });
      }
      throw error;
    }
    res
      .status(201)
      .json({ data: { id: Number(result.lastInsertRowid), name, email: address, role: 'user' } });
  });

  router.post('/login', async (req, res, next) => {
    objectBody(req.body, ['email', 'password']);
    const address = email(req.body.email);
    const password = text(req.body.password, 'password', 1, 128, false);
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(address);
    if (!user || !(await verifyPassword(password, user.password_hash))) {
      throw new HttpError(401, 'INVALID_CREDENTIALS', 'Neteisingas el. paštas arba slaptažodis.');
    }
    req.session.regenerate((error) => {
      if (error) return next(error);
      req.session.userId = user.id;
      req.session.save((error) => {
        if (error) return next(error);
        res.json({ data: { id: user.id, name: user.name, email: user.email, role: user.role } });
      });
    });
  });

  router.post('/logout', requireUser, (req, res, next) => {
    req.session.destroy((error) => {
      if (error) return next(error);
      res.clearCookie('spendly.pd2.sid', { path: '/', httpOnly: true, sameSite: 'lax' });
      res.status(204).end();
    });
  });
  return router;
}
