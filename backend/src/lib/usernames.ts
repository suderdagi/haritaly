import { Prisma } from '@prisma/client';

/**
 * 3–20 lowercase letters, digits, dots and underscores, as on most apps: "sude", "sude.erdagi", "mert_34".
 * A dot can't start or end it or come twice in a row.
 */
export const USERNAME_PATTERN = /^(?!.*\.\.)[a-z0-9_][a-z0-9_.]{1,18}[a-z0-9_]$/;

/** "Sude Erdağı" -> "sudeerdagi": the name in plain lowercase letters, or "haritaly" if too little is left. */
export function usernameFromName(firstName?: string | null, lastName?: string | null): string {
  const base = `${firstName ?? ''}${lastName ?? ''}`
    .toLowerCase()
    .replace(/ı/g, 'i')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 16);
  return base.length >= 3 ? base : 'haritaly';
}

/** The first of "sudeerdagi", "sudeerdagi2", "sudeerdagi3"… missing from the usernames already taken. */
export function nextFreeUsername(base: string, taken: ReadonlySet<string>): string {
  if (!taken.has(base)) return base;
  for (let n = 2; ; n++) {
    if (!taken.has(`${base}${n}`)) return `${base}${n}`;
  }
}

/** Whether a failed write lost a race for the same username (and not, say, the same email). */
export function isUsernameTaken(error: unknown): boolean {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2002') return false;
  const target = error.meta?.target;
  return Array.isArray(target) ? target.includes('username') : String(target ?? '').includes('username');
}
