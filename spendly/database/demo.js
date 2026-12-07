import { loadConfig } from '../server/config.js';
import { openDatabase } from '../server/db.js';
import { listTransactions } from '../server/repository.js';

const db = openDatabase(loadConfig().dbPath);
try {
  const user = db
    .prepare('SELECT id, name, role FROM users WHERE email = ?')
    .get('demo@spendly.test');
  if (!user) {
    throw new Error('Pirma paleiskite npm run db:seed.');
  }
  const rows = listTransactions(db, user);
  console.log(user.name);
  console.table(
    rows.map((row) => ({
      id: row.id,
      title: row.title,
      category: row.categoryName,
      amountCents: row.amountCents,
      type: row.type,
      date: row.date,
    })),
  );
} finally {
  db.close();
}
