// Run with: npm run migrate [up|down]
// Reads PGHOST, PGPORT, etc. from .env (or the environment).
import 'dotenv/config';
import { runner } from 'node-pg-migrate';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const direction = (process.argv[2] ?? 'up') as 'up' | 'down';

const { PGUSER, PGPASSWORD, PGHOST = 'localhost', PGPORT = '5432', PGDATABASE } = process.env;

await runner({
  databaseUrl: `postgres://${PGUSER}:${PGPASSWORD}@${PGHOST}:${PGPORT}/${PGDATABASE}`,
  migrationsTable: 'pgmigrations',
  dir: join(__dirname, 'migrations'),
  direction,
  log: (msg) => console.log(msg),
});
