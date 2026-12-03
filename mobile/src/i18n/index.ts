import { en, Strings } from './en';
import { language } from './language';
import { tr } from './tr';
import { upperTr } from './turkish';

export { language } from './language';
export type { Language } from './language';
export { localizeServerError } from './serverErrors';

/** All texts in the phone's language: `t.common.cancel`, `t.people.subtitle(3, 5)`. */
export const t: Strings = language === 'tr' ? tr : en;

/** Uppercase with the language's rules; Turkish turns "i" into "İ". */
export const toUpper = (s: string) => (language === 'tr' ? upperTr(s) : s.toUpperCase());
