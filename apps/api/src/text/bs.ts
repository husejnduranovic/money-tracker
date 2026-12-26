import type { Category } from '@money-tracker/shared';

/**
 * Text inside the exported CSV file. All text on screen is in apps/web/src/text/bs.ts,
 * and a test there checks that the category names are the same.
 */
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
    drinks: 'Piće',
    tobacco: 'Cigarete i duhan',
    transport: 'Prijevoz',
    bills: 'Računi',
    shopping: 'Kupovina',
    health: 'Zdravlje',
    entertainment: 'Zabava',
    other: 'Ostalo',
  } satisfies Record<Category, string>,
};
