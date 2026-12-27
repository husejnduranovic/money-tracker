import { simplify } from './numbers.js';

// Well-known supermarkets in Bosnia and Herzegovina. When only the name of one is written, as in "bingo 47,30", the
// category is always Hrana: Claude sometimes takes Bingo for the game. Keep this list short: only shops that most people
// know and that mainly sell food. The forms are without č/ć/š/ž/đ and capital letters.
const SHOPS = [
  ['bingo', 'bingu', 'binga'],
  ['konzum', 'konzumu', 'konzuma'],
  ['mercator', 'mercatoru', 'mercatora', 'merkator', 'merkatoru', 'merkatora'],
  ['amko', 'amku', 'amka'],
].flat();

/** True when an item is only the name of such a shop: "Bingo", "u Konzumu". Not for "cigare u Bingu". */
export function isFoodShop(item: string): boolean {
  return SHOPS.includes(simplify(item).replace(/^(u|iz) /, ''));
}
