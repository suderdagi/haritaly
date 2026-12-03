/**
 * The bit of Turkish grammar the web pages need: the possessive suffix after a name, following vowel
 * harmony and written after an apostrophe ("Sude’nin", "Mert’in", "Burak’ın"). The app has the same
 * rules in mobile/src/i18n/turkish.ts.
 */

const VOWELS = 'aıoueiöü';

// Accented vowels in foreign names count as their plain Turkish vowel
const FOLD: Record<string, string> = {
  â: 'a', á: 'a', à: 'a', é: 'e', è: 'e', ê: 'e', î: 'i', í: 'i', ì: 'i', ó: 'o', ò: 'o', ô: 'o', û: 'u', ú: 'u', ù: 'u',
};

// The last vowel of a word decides the vowel of the suffix
const SUFFIX_VOWEL: Record<string, string> = { a: 'ı', ı: 'ı', e: 'i', i: 'i', o: 'u', u: 'u', ö: 'ü', ü: 'ü' };

const lowerTr = (s: string) => s.replace(/I/g, 'ı').replace(/İ/g, 'i').toLowerCase();
const isLetter = (c: string) => c.toLowerCase() !== c.toUpperCase();

/** Possessive "of": Sude’nin, Mert’in, Burak’ın, Oğuz’un, Gül’ün */
export function genitive(name: string): string {
  const letters = [...lowerTr(name)].map((c) => FOLD[c] ?? c).filter(isLetter);
  const lastVowel = [...letters].reverse().find((c) => VOWELS.includes(c));
  // A word with no vowel at all, such as "brk", gets "i"
  const vowel = SUFFIX_VOWEL[lastVowel ?? 'e'];
  const endsInVowel = VOWELS.includes(letters[letters.length - 1] ?? '');
  return `${name}’${endsInVowel ? 'n' : ''}${vowel}n`;
}
