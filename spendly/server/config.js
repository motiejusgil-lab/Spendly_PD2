import { randomBytes } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = fileURLToPath(new URL('../', import.meta.url));

export function loadConfig(env = process.env) {
  const port = Number(env.PORT || 3005);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT turi būti sveikasis skaičius nuo 1 iki 65535.');
  }
  const dataDir = path.resolve(projectRoot, env.DATA_DIR || 'var');
  mkdirSync(dataDir, { recursive: true });
  return {
    host: '127.0.0.1',
    port,
    secret: randomBytes(32).toString('hex'),
    dbPath: path.join(dataDir, 'spendly-pd2.sqlite'),
    clientDir: path.resolve(projectRoot, env.CLIENT_DIR || 'client'),
  };
}
