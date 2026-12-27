import { simplify } from './numbers.js';

// A second check next to Claude's own answer. These words often mean that money was received, lent or handed over, not
// spent. They never decide that something isn't an expense, because "dao 5 za kafu" is one. They only open the preview.
// Too many matches cost one tap, a missing word can cost a wrong expense. So when in doubt, a word belongs here.

const WORDS = [
  '(iz|po)?vra(ti|ca|ce)\\w*', // vratio, vratila, vraća, povratio
  'povrat\\w*',
  '(za)?dobi(o|la|li|le|h|jem|je|jam|t|ti)?',
  'dobiva\\w*',
  '(po|u)?zajm\\w*',
  'pozajmi\\w*',
  'posu(di|duj|den)\\w*', // not "posuda" and "posuđe"
  'dug(a|u|ovi|ove|ova|uje\\w*|ovao|ovala)?',
  '(iz|pro|pre|u)?da(o|la|li|le|do|doh|jem|je|ju|t|ti)', // dao, dala, prodao, predao, izdao
  'primi(o|la|li|le|h|m|ti)?',
  'prima\\w*',
  'cast(i|io|ila|ili|ile)',
  'uplati(o|la|li|le)',
  '(gave|given|got|received|lent|borrowed|loan|loaned|owe|owed|refund|refunded|returned|sold)',
];
const PATTERN = new RegExp(`(?<!\\p{L})(${WORDS.join('|')})(?!\\p{L})`, 'u');

/** True when the text has a word that often goes with money that wasn't spent. */
export function mayNotBeSpent(text: string): boolean {
  return PATTERN.test(simplify(text));
}
