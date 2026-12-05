/**
 * The server's rules for usernames: 3–20 lowercase letters, digits, dots and underscores, with no dot at
 * the start or end or twice in a row. Checked here too, so the form can say what's wrong before saving.
 */
export const USERNAME_PATTERN = /^(?!.*\.\.)[a-z0-9_][a-z0-9_.]{1,18}[a-z0-9_]$/;

/** What was typed, the way it is saved: without the @ and spaces, in lowercase. */
export const cleanUsername = (typed: string) => typed.trim().replace(/^@/, '').toLowerCase();
