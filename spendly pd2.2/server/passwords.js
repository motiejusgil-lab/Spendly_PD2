import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';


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

