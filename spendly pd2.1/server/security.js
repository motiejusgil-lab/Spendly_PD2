import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { HttpError, forbidden } from './errors.js';

const scrypt = promisify(scryptCallback);
const scryptOptions = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };

export async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const hash = await scrypt(password, salt, 64, scryptOptions);
  return `${salt}$${hash.toString('hex')}`;
}

export async function verifyPassword(password, encoded) {
  const [salt, digest] = encoded.split('$');
  if (!salt || !digest) {
    return false;
  }
  const expected = Buffer.from(digest, 'hex');
  const actual = await scrypt(password, salt, 64, scryptOptions);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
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
