import { Router } from 'express';
import { listTransactions, summary } from '../repository.js';

function csvCell(value) {
  let text = String(value);
  if (/^\s*[=+\-@＝＋－＠]/u.test(text)) {
    text = '\t' + text;
  }
  return '"' + text.replaceAll('"', '""') + '"';
}


export function reportsRouter(db) {
  const router = Router();

  router.get('/summary', (req, res) => {
    res.json({ data: summary(db, req.user, req.query) });
  });

  router.get('/export.csv', (req, res) => {
    const rows = listTransactions(db, req.user, req.query);
    const lines = [
      ['Data', 'Tipas', 'Pavadinimas', 'Kategorija', 'Suma (EUR)', 'Pastabos', 'Naudotojas'],
    ];
    for (const row of rows) {
      lines.push([
        row.date,
        row.type,
        row.title,
        row.categoryName,
        (row.amountCents / 100).toFixed(2).replace('.', ','),
        row.description,
        row.ownerName,
      ]);
    }
    const csv = lines.map((line) => line.map(csvCell).join(';')).join('\r\n');
    res.set('Content-Type', 'text/csv; charset=utf-8');
    res.set('Content-Disposition', 'attachment; filename="spendly.csv"');
    res.send('\uFEFF' + csv + '\r\n');
  });

  return router;
}
