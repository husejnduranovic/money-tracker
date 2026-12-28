// The invented data may only ever reach its own database on this computer. Checked before anything connects,
// and once more by asking the database for its name before the first row is written.

import { isOnline } from '../src/online.js';

export const MOCK_DATABASE = 'money_tracker_mock';

const LOCAL = ['127.0.0.1', 'localhost'];

/** Throws unless every address is local and the database is the one for invented data. Never shows the address itself. */
export function requireMockDatabase(env: Record<string, string | undefined>): void {
  const { DATABASE_URL = '', APP_URL = 'http://localhost:3000', NODE_ENV } = env;
  const refuse = (reason: string): never => {
    throw new Error(`Refusing to use invented data here: ${reason}. Start it with "npm run dev:mock".`);
  };
  if (isOnline(env)) refuse('this is the online app');
  if (NODE_ENV === 'production') refuse('this is a production build');
  if (!URL.canParse(DATABASE_URL) || !URL.canParse(APP_URL)) return refuse('an address is missing');
  const database = new URL(DATABASE_URL);
  if (!LOCAL.includes(database.hostname)) refuse('the database is not on this computer');
  // "?host=..." would lead somewhere else than the name in front of it.
  if (database.search !== '') refuse('the address of the database has extra settings');
  if (database.pathname !== `/${MOCK_DATABASE}`) refuse(`the database is not ${MOCK_DATABASE}`);
  if (!LOCAL.includes(new URL(APP_URL).hostname)) refuse('the app is not on this computer');
}
