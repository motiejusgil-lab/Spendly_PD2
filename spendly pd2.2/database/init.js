
import { loadConfig } from '../server/config.js';
import { openDatabase } from '../server/db.js';


const config = loadConfig();
const db = openDatabase(config.dbPath);
console.log('DB sukurta.');

db.close();
