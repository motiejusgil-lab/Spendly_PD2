import { HttpError, forbidden } from './errors.js';

export function authRateLimit() {
  const windowMs = 60_000;
  const maxAttempts = 20;
  const attempts = new Map();
  let nextCleanup = 0;

  return (req, res, next) => {
    const now = Date.now();
    if (now >= nextCleanup) {
      for (const [address, entry] of attempts) {
        if (entry.expires <= now) attempts.delete(address);
      }
      nextCleanup = now + windowMs;
    }

    const address = req.ip;
    let entry = attempts.get(address);
    if (!entry || entry.expires <= now) {
      entry = { count: 0, expires: now + windowMs };
      attempts.set(address, entry);
    }
    if (entry.count >= maxAttempts) {
      res.set('Retry-After', String(Math.ceil((entry.expires - now) / 1000)));
      return next(new HttpError(429, 'AUTH_LIMIT', 'Per daug bandymų. Pabandykite vėliau.'));
    }
    entry.count += 1;
    next();
  };
}

export function csrf(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return next();
  }
  const provided = req.get('X-CSRF-Token');
  const expected = req.session.csrfToken;
  if (!expected || provided !== expected) {
    return next(new HttpError(403, 'CSRF_INVALID', 'Atnaujinę puslapį, bandykite dar kartą.'));
  }
  next();
}

export function loadUser(db) {
  return (req, res, next) => {
    if (req.session.userId) {
      req.user = db
        .prepare('SELECT id, name, email, role, created_at AS createdAt FROM users WHERE id = ?')
        .get(req.session.userId);
    }
    next();
  };
}

export function requireUser(req, res, next) {
  if (!req.user) {
    return next(new HttpError(401, 'UNAUTHENTICATED', 'Prisijunkite.'));
  }
  next();
}

export function requireAdmin(req, res, next) {
  if (req.user.role !== 'admin') {
    return next(forbidden());
  }
  next();
}
