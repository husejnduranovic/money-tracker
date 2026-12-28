// Checks that run once, when the API starts on Railway. A wrong setting stops the start, so it can't go unnoticed.

/** Railway gives these to every program it runs. On our own computers there are none. */
export const isOnline = (env: Record<string, string | undefined>) => Object.keys(env).some((name) => name.startsWith('RAILWAY_'));

const AMSTERDAM = 'europe-west4';

/** What is wrong with the settings of the online app. Names only, never values. Empty is good. */
export function onlineProblems(env: Record<string, string | undefined>): string[] {
  if (!isOnline(env)) return [];
  const { DATABASE_URL = '', APP_URL = '', NODE_ENV, RAILWAY_REPLICA_REGION = '' } = env;
  const database = URL.canParse(DATABASE_URL) ? new URL(DATABASE_URL) : null;
  const isPrivate = database?.hostname.endsWith('.railway.internal') === true && !database.searchParams.has('host');
  return [
    NODE_ENV !== 'production' && 'NODE_ENV must be production',
    !isPrivate && 'DATABASE_URL must be the private address, which ends with .railway.internal',
    database !== null && /mock|test/.test(database.pathname) && 'DATABASE_URL leads to a database for invented data or tests',
    !APP_URL.startsWith('https://') && 'APP_URL must begin with https://',
    !RAILWAY_REPLICA_REGION.startsWith(AMSTERDAM) && 'the region must be Amsterdam (EU West)',
  ].filter((problem) => problem !== false);
}
