import { HttpError, forbidden } from './errors.js';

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
