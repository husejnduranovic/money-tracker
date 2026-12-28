import type { Category } from './expenses.js';
import { simplify } from './names.js';

// Expenses that are not a choice: what is never suggested as a cut, and what says nothing about a normal day.

/**
 * Never on the list, in any category: a home, loans, bills, health, children and what the law asks for. A list of words
 * always has gaps, so an unknown expense that comes every month is also never suggested (see findMonthly).
 */
const RENT = 'kirij|stanarin|garsonjer|najam|najm(?!anj)|zakup|hipotek|kredit|rat(a|e|u|om|ama)$|lizing|leasing';
const PROTECTED = new RegExp(
  `^(${[
    `${RENT}|stan(a|u)?$|renta?$|dug$|duga$|dugov|pozajmic`,
    'struj|elektro(priv|distrib)|vod[aeiu]$|vodovod|plin|gas$|sarajevogas|grijanj|toplan|ogrjev|drva$|pelet|ugalj|rezij|komunal|odvoz|smec|racun',
    'internet|wifi|telefon|mobitel|mobiteln|telemach|telekom|telecom|mtel|tel$|eronet',
    'lijek|lijec|apotek|tablet[aeiu]$|inzulin|insulin|antibiotik|injekcij|inhalator|terapij|fizioterap|ljekar|doktor|zubar|stomatolog|psiholog|psihijat|ortoped|bolnic|klinik|ambulant|ordinacij|operacij|laborator|nalaz|vakcin|pregled|naocal|trudnic|suplement|zdravlj|zdravstv|medicin|vitamin|psihoterap|ginekolog|kardiolog|dermatolog|pedijat|okulist|ultrazvuk|plomb|dioptrij|sociv|brufen|paracetamol|aspirin|kafetin|andol|lupocet|nurofen',
    'vrtic|obdanist|jaslic|dadilj|skol|fakultet|udzbeni|pelen|beb(a|e|i|u|o|om|ama)$|alimentacij|njegovatelj',
    'osiguranj|kasko|polic[ae]$|porez|doprinos|taks[ae]$|registracij|kazn',
  ].join('|')})`,
);

const words = (item: string) => simplify(item).split(/[^a-z0-9]+/);
export const hasWord = (item: string, pattern: RegExp) => words(item).some((word) => pattern.test(word));
/** Also for the text that Claude writes: it may not mention these either. */
export const isProtected = (item: string) => hasWord(item, PROTECTED);

const RENT_ONLY = new RegExp(`^(${RENT})`);
/** "Stan", "Moj stan" and "Stan decembar", but not "Sijalica za stan" or "rent a car". */
const HOME = /^((za|moj|nas|januar|februar|mart|april|maj|juni?|juli?|avgust|august|septembar|oktobar|novembar|decembar) )*(stan(a|u)?|renta?)(?![a-z])(?! a car)/;
/** What comes once a month and says nothing about how someone spends on a day: every bill, and rent or a loan in any category. */
export const isRentOrBill = ({ category, item }: { category: Category; item: string }) => category === 'bills' || hasWord(item, RENT_ONLY) || HOME.test(simplify(item).trim());
