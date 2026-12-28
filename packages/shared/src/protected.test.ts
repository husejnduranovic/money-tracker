import { describe, expect, it } from 'vitest';
import { isProtected, isRentOrBill } from './protected.js';

describe('what is never suggested as a cut', () => {
  it.each([
    'Kirija', 'Stanarina decembar', 'Garsonjera', 'Stan', 'Rata za auto', 'Plaćanje na rate', 'S ratama', 'Kredit', 'Struja', 'Vodovod', 'm:tel', 'BH Telecom', 'Internet',
    'Lijekovi', 'Brufen', 'Vitamini', 'Vitamin C', 'Dioptrijska sočiva', 'Naočale', 'Psihoterapija', 'Ginekolog', 'Kardiolog', 'Dermatolog', 'Pedijatar', 'Kod pedijatra', 'Okulista', 'Ultrazvuk',
    'Renta', 'Suplementi', 'Hrana za bebu', 'Stomatološki pregled', 'Plomba', 'Zubar', 'Medicinski nalaz', 'Vrtić', 'Pelene', 'Kasko', 'Osiguranje', 'Registracija auta',
  ])('%s', (item) => expect(isProtected(item)).toBe(true));

  it.each(['Kafa', 'Burek', 'Cigarete', 'Taksi', 'Netflix', 'Teretana', 'Najmanja pizza', 'Sok', 'Hotel', 'Patike', 'Dostava'])('not %s', (item) => expect(isProtected(item)).toBe(false));
});

describe('rent and bills, which say nothing about a normal day', () => {
  it.each(['Stan', 'stan decembar', 'Za stan', 'Moj stan', 'Decembar stan', 'Renta', 'Kirija', 'Garsonjera', 'Rent', 'Rata kredita'])('%s', (item) => expect(isRentOrBill({ category: 'other', item })).toBe(true));
  it.each(['Sijalica za stan', 'Rent a car', 'Boja za stan', 'Stanica', 'Kafa', 'Vitamini'])('not %s', (item) => expect(isRentOrBill({ category: 'other', item })).toBe(false));
  it('every expense in the category for bills', () => expect(isRentOrBill({ category: 'bills', item: 'Bilo šta' })).toBe(true));
});
