// Starts the app with six months of invented expenses, in a database of its own: "npm run dev:mock".
// The address of the database is made here and never read from .env, so your normal database or one on the
// internet can't be reached even by mistake. "npm run mock:reset" deletes only the invented one.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import net from 'node:net';
import { fileURLToPath } from 'node:url';

const DATABASE = 'money_tracker_mock';
const root = fileURLToPath(new URL('..', import.meta.url));
const envFile = new URL('../.env', import.meta.url);

function stop(message) {
  console.error(message);
  process.exit(1);
}

if (!existsSync(envFile)) stop('There is no .env yet. Run "npm run setup:env" first.');
process.loadEnvFile(envFile);
const password = process.env.POSTGRES_PASSWORD;
if (!password) stop('POSTGRES_PASSWORD is missing in .env.');

function run(command, extra = {}) {
  const { status } = spawnSync(command, { cwd: root, shell: true, stdio: 'inherit', env: { ...process.env, ...extra } });
  if (status !== 0) stop(`This didn't work: ${command}`);
}
/** One command for PostgreSQL inside our own Docker container. */
const sql = (text) => spawnSync('docker', ['compose', 'exec', '-T', 'db', 'psql', '-U', 'money_tracker', '-d', 'postgres', '-tAc', text], { cwd: root, encoding: 'utf8' });

const isFree = (port) =>
  new Promise((resolve) => {
    const socket = net.connect(port, '127.0.0.1');
    socket.once('connect', () => (socket.destroy(), resolve(false)));
    socket.once('error', () => resolve(true));
  });

if (process.argv.includes('--reset')) {
  const { status, stderr } = sql(`DROP DATABASE IF EXISTS ${DATABASE} WITH (FORCE)`);
  if (status !== 0) stop(stderr || 'Docker is not running.');
  console.log('The invented data is deleted. "npm run dev:mock" makes it again at the next login.');
  process.exit(0);
}

for (const port of [3000, 4000]) {
  if (!(await isFree(port))) stop(`Port ${port} is busy. Stop "npm run dev" first (Ctrl+C), then try again.`);
}

run('docker compose up -d --wait');
const found = sql(`SELECT 1 FROM pg_database WHERE datname = '${DATABASE}'`);
if (found.status !== 0) stop(found.stderr);
if (found.stdout.trim() !== '1') {
  const made = sql(`CREATE DATABASE ${DATABASE}`);
  if (made.status !== 0) stop(made.stderr);
}

const env = {
  DATABASE_URL: `postgresql://money_tracker:${password}@127.0.0.1:5432/${DATABASE}`,
  API_HOST: '127.0.0.1',
  API_PORT: '4000',
  API_URL: 'http://127.0.0.1:4000',
  APP_URL: 'http://localhost:3000', // the address that Google knows
};
delete process.env.NODE_ENV;
run('npm run codegen', env);
run('npm run db:deploy', env);

console.log('\nInvented data, in its own database. Open http://localhost:3000 and log in with Google.\n');
const child = spawn('npx concurrently -k -n shared,api,web "npm run dev -w packages/shared" "npm run dev:mock -w apps/api" "npm run dev -w apps/web"', {
  cwd: root,
  shell: true,
  stdio: 'inherit',
  env: { ...process.env, ...env },
});
child.on('exit', (code) => process.exit(code ?? 0));
