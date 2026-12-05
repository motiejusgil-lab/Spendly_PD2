import { loadConfig } from './config.js';
import { createApp } from './app.js';

const config = loadConfig();
const { app, db } = createApp(config);

const server = app.listen(config.port, config.host, () => {
  console.log(`Spendly: http://${config.host}:${config.port}`);
});
server.on('error', (error) => {
  console.error('Nepavyko paleisti serverio:', error.code);
  db.close();
  process.exitCode = 1;
});
