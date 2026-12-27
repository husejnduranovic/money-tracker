import type { Category } from '@money-tracker/shared';

// The only texts the API writes itself. All other text is in apps/web/src/text/bs.ts.

/** Shown when Google doesn't tell us a name. */
export const unnamedUser = 'Korisnik bez imena';

/** Text inside the exported CSV file. A test in apps/web checks that shared names are the same. */
export const csvText = {
  columns: [
    'Datum',
    'Prostor',
    'Stavka',
    'Kategorija',
    'Iznos (KM)',
    'Uneseni iznos',
    'Unesena valuta',
  ],
  privateSpace: 'Privatno',
  currencies: { BAM: 'KM', EUR: 'EUR' },
  categories: {
    food: 'Hrana',
    drinks: 'Kafa i piće',
    tobacco: 'Cigarete i duhan',
    transport: 'Prijevoz',
    bills: 'Računi',
    shopping: 'Kupovina',
    health: 'Zdravlje',
    entertainment: 'Zabava',
    other: 'Ostalo',
  } satisfies Record<Category, string>,
};
