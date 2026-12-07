import { fileURLToPath } from 'node:url';
import { loadConfig } from '../server/config.js';
import { openDatabase } from '../server/db.js';
import { hashPassword } from '../server/passwords.js';

export async function seedDatabase(db) {
  if (
    db.prepare('SELECT COUNT(*) AS n FROM users').get().n ||
    db.prepare('SELECT COUNT(*) AS n FROM categories').get().n
  ) {
    throw new Error('Pradiniai duomenys įrašomi tik į tuščią DB.');
  }
  const userHash = await hashPassword('SpendlyDemo123!');
  const adminHash = await hashPassword('SpendlyAdmin123!');
  const otherHash = await hashPassword('SpendlyDemo123!');
  const now = new Date().toISOString();
  const today = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Europe/Vilnius',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(now));

  db.exec('BEGIN');
  try {
    const users = [
      ['Demo naudotojas', 'demo@spendly.test', userHash, 'user'],
      ['Administratorius', 'admin@spendly.test', adminHash, 'admin'],
      ['Kitas naudotojas', 'kitas@spendly.test', otherHash, 'user'],
    ];
    for (const user of users) {
      db.prepare(
        'INSERT INTO users(name,email,password_hash,role,created_at) VALUES(?,?,?,?,?)',
      ).run(...user, now);
    }
    const categories = [
      ['Maistas', 'expense'],
      ['Transportas', 'expense'],
      ['Būstas', 'expense'],
      ['Pramogos', 'expense'],
      ['Atlyginimas', 'income'],
      ['Kitos pajamos', 'income'],
    ];
    for (const category of categories) {
      db.prepare('INSERT INTO categories(name,type) VALUES(?,?)').run(...category);
    }
    const rows = [
      [1, 5, 'Atlyginimas', 185000, 'income'],
      [1, 6, 'Papildomos pajamos', 12000, 'income'],
      [1, 1, 'Maisto produktai', 5630, 'expense'],
      [1, 2, 'Autobuso bilietas', 250, 'expense'],
      [1, 3, 'Būsto nuoma', 45000, 'expense'],
      [1, 4, 'Kinas', 2199, 'expense'],
      [1, 1, 'Pietūs', 890, 'expense'],
      [3, 5, 'Tai yra kito naudotojo atlyginimas', 120000, 'income'],
      [3, 2, 'Kito naudotojo kelionė', 500, 'expense'],
    ];
    for (const [ownerId, categoryId, title, amount, type] of rows) {
      db.prepare(
        `INSERT INTO transactions
        (owner_id,category_id,title,description,amount_cents,type,date,created_at,updated_at)
        VALUES(?,?,?,'Demonstracinis įrašas.',?,?,?,?,?)`,
      ).run(ownerId, categoryId, title, amount, type, today, now, now);
    }
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const db = openDatabase(loadConfig().dbPath);
  try {
    await seedDatabase(db);
    console.log('Sukurta');
  } finally {
    db.close();
  }
}
