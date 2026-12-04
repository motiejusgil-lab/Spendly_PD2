
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = fileURLToPath(new URL('../', import.meta.url));

export function loadConfig(env = process.env) {
  const dataDir = path.resolve(projectRoot, env.DATA_DIR || 'var');
  mkdirSync(dataDir, { recursive: true });
  return {
    dbPath: path.join(dataDir, 'spendly-pd2.sqlite'),
  };
}
