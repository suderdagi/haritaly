/**
 * Server logs, one JSON object per line: { time, level, event, ...details }.
 *
 * Vercel's log viewer filters JSON lines by their fields, so "every llm_request_failed this week" is one
 * search instead of reading free text. Logs are kept by the hosting provider and read by people, so nothing
 * personal goes in whole: email addresses are masked wherever they appear (s***@gmail.com), and callers pass
 * ids and counts rather than names, notes or request bodies.
 */

type Level = 'info' | 'warn' | 'error';
type Details = Record<string, unknown>;

const EMAIL = /([A-Za-z0-9._%+-])[A-Za-z0-9._%+-]*@([A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+)/g;

/** "sude@example.com" → "s***@example.com". The domain stays: it helps tell a provider's problem apart. */
export function maskEmails(text: string): string {
  return text.replace(EMAIL, '$1***@$2');
}

// Enough for an error with its cause, or a short list of validation issues; a deeper or longer value is cut
const MAX_DEPTH = 5;
const MAX_ITEMS = 20;

/** Turns a value into something safe to log: errors keep their name, message, code, cause and stack. */
function clean(value: unknown, depth = 0): unknown {
  if (typeof value === 'string') return maskEmails(value);
  if (typeof value === 'bigint') return value.toString();
  if (value === null || typeof value !== 'object') return value;
  if (value instanceof Date) return value.toISOString();
  if (depth >= MAX_DEPTH) return '[cut]';

  if (value instanceof Error) {
    const { code, cause } = value as Error & { code?: unknown; cause?: unknown };
    return clean(
      {
        name: value.name,
        message: value.message,
        ...(code !== undefined && { code }),
        ...(cause !== undefined && { cause }),
        stack: value.stack,
      },
      depth + 1
    );
  }
  if (Array.isArray(value)) {
    return value.slice(0, MAX_ITEMS).map((item) => clean(item, depth + 1));
  }
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, clean(item, depth + 1)]));
}

function write(level: Level, event: string, details: Details = {}) {
  const line = JSON.stringify({ time: new Date().toISOString(), level, event, ...(clean(details) as Details) });
  if (level === 'error') console.error(line);
  else if (level === 'warn') console.warn(line);
  else console.info(line);
}

export const log = {
  info: (event: string, details?: Details) => write('info', event, details),
  warn: (event: string, details?: Details) => write('warn', event, details),
  error: (event: string, details?: Details) => write('error', event, details),
};
