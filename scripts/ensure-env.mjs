// Creates server/.env from .env.example on first install so the server starts
// without any manual setup. An existing .env is never touched.
import { existsSync, copyFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const server = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'server');
const env = path.join(server, '.env');
if (!existsSync(env)) {
  copyFileSync(path.join(server, '.env.example'), env);
  console.log('Created server/.env from .env.example (add API keys there if you want web topics).');
}
