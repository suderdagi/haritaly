/**
 * Turkish grammar the interface needs. Suffixes follow vowel harmony and are written after an
 * apostrophe because they attach to names: "Mert’in", "Ayşe’nin", "Burak’ı", "Mert Kaya’yı", "İzmir’de".
 */

const VOWELS = 'aıoueiöü';

// Accented vowels in foreign names count as their plain Turkish vowel
const FOLD: Record<string, string> = {
  â: 'a', á: 'a', à: 'a', é: 'e', è: 'e', ê: 'e', î: 'i', í: 'i', ì: 'i', ó: 'o', ò: 'o', ô: 'o', û: 'u', ú: 'u', ù: 'u',
};

/** Lowercase the Turkish way: I → ı, İ → i. */
export const lowerTr = (s: string) => s.replace(/I/g, 'ı').replace(/İ/g, 'i').toLowerCase();

/** Uppercase the Turkish way: i → İ, ı → I. Plain toUpperCase would turn "i" into "I". */
export const upperTr = (s: string) => s.replace(/i/g, 'İ').toUpperCase();

export const capitalizeTr = (s: string) => upperTr(s.charAt(0)) + s.slice(1);

const isLetter = (c: string) => c.toLowerCase() !== c.toUpperCase();

type SuffixVowel = 'ı' | 'i' | 'u' | 'ü';

// The last vowel of a word decides the vowel of the suffix
const SUFFIX_VOWEL: Record<string, SuffixVowel> = { a: 'ı', ı: 'ı', e: 'i', i: 'i', o: 'u', u: 'u', ö: 'ü', ü: 'ü' };

/** The letters of a word in lowercase, with accented vowels folded */
const lettersOf = (word: string) => [...lowerTr(word)].map((c) => FOLD[c] ?? c).filter(isLetter);

// A word with no vowel at all, such as a username like "brk", is read as if it ended in "e"
const lastVowelOf = (letters: string[]) => [...letters].reverse().find((c) => VOWELS.includes(c)) ?? 'e';

/**
 * The vowel a suffix takes after this word (a, ı → ı; e, i → i; o, u → u; ö, ü → ü), and whether the
 * word ends in a vowel, which adds a buffer letter (Ayşe'nin, Ayşe'yi).
 */
function harmony(word: string): { vowel: SuffixVowel; endsInVowel: boolean } {
  const letters = lettersOf(word);
  return { vowel: SUFFIX_VOWEL[lastVowelOf(letters)], endsInVowel: VOWELS.includes(letters[letters.length - 1] ?? '') };
}

// After these consonants a suffix's "d" hardens into "t" (Paris'te, Muş'ta)
const VOICELESS = 'çfhkpsşt';

/** Possessive "of": Mert'in, Ayşe'nin, Burak'ın, Oğuz'un, Gül'ün */
export function genitive(name: string): string {
  const { vowel, endsInVowel } = harmony(name);
  return `${name}’${endsInVowel ? 'n' : ''}${vowel}n`;
}

/** Object form: Mert'i, Ayşe'yi, Burak'ı, Oğuz'u */
export function accusative(name: string): string {
  const { vowel, endsInVowel } = harmony(name);
  return `${name}’${endsInVowel ? 'y' : ''}${vowel}`;
}

/** A plural noun with "your" or "their": kafeler → kafelerin / kafeleri, restoranlar → restoranların / restoranları */
export function pluralPossessive(plural: string, person: 'you' | 'they'): string {
  const { vowel } = harmony(plural);
  return person === 'you' ? `${plural}${vowel}n` : `${plural}${vowel}`;
}

/** Locative "in": İstanbul’da, İzmir’de, Paris’te, New York’ta. For names, not numbers. */
export function locative(name: string): string {
  const letters = lettersOf(name);
  const vowel = 'aıou'.includes(lastVowelOf(letters)) ? 'a' : 'e';
  return `${name}’${VOICELESS.includes(letters[letters.length - 1] ?? '') ? 't' : 'd'}${vowel}`;
}
