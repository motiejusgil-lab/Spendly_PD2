import express from 'express';
import session from 'express-session';
import { openDatabase } from './db.js';
import { loadUser, csrf, requireUser } from './security.js';
import { HttpError, errorHandler } from './errors.js';
import { authRouter } from './routes/auth.js';
import { categoriesRouter } from './routes/categories.js';
import { transactionsRouter } from './routes/transactions.js';
import { reportsRouter } from './routes/reports.js';

export function createApp(config, logger = console) {
  const db = openDatabase(config.dbPath);
  const app = express();
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.set({
      'Content-Security-Policy':
        "default-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'; object-src 'none'",
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
    });
    next();
  });
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  app.use(
    '/api',
    session({
      name: 'spendly.pd2.sid',
      secret: config.secret,
      resave: false,
      saveUninitialized: false,
      cookie: { httpOnly: true, sameSite: 'lax', maxAge: 8 * 60 * 60 * 1000 },
    }),
  );
  app.use('/api', express.json({ limit: '32kb' }), loadUser(db), csrf);
  app.use('/api/auth', authRouter(db));
  app.use('/api', requireUser);
  app.use('/api/categories', categoriesRouter(db));
  app.use('/api/transactions', transactionsRouter(db));
  app.use('/api/reports', reportsRouter(db));
  app.use('/api', (req, res, next) =>
    next(new HttpError(404, 'NOT_FOUND', 'API adresas nerastas.')),
  );
  app.use(express.static(config.clientDir, { dotfiles: 'deny' }));
  app.use((req, res) => res.status(404).type('text').send('Puslapis nerastas.'));
  app.use(errorHandler(logger));
  return { app, db };
}
