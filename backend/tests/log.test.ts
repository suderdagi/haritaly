import { afterEach, describe, expect, it, vi } from 'vitest';
import { log, maskEmails } from '@/src/lib/log';

afterEach(() => {
  vi.restoreAllMocks();
});

/** Captures what one log call writes and parses it back. */
function capture(level: 'info' | 'warn' | 'error', write: () => void) {
  const spy = vi.spyOn(console, level).mockImplementation(() => undefined);
  write();
  expect(spy).toHaveBeenCalledTimes(1);
  const [line] = spy.mock.calls[0];
  expect(typeof line).toBe('string');
  return JSON.parse(line as string);
}

describe('maskEmails', () => {
  it('keeps the first letter and the domain', () => {
    expect(maskEmails('sude.erdagi@gmail.com')).toBe('s***@gmail.com');
    expect(maskEmails('a@b.co')).toBe('a***@b.co');
  });

  it('masks every address in a longer text and leaves the rest alone', () => {
    expect(maskEmails('from ayse@example.com to mert+test@mail.example.org, sent')).toBe(
      'from a***@example.com to m***@mail.example.org, sent'
    );
    expect(maskEmails('@sude.e is a username, not an email')).toBe('@sude.e is a username, not an email');
  });
});

describe('log', () => {
  it('writes one JSON line with the time, level and event first', () => {
    const entry = capture('info', () => log.info('account_deleted', { userId: 7, photos: 3 }));
    expect(Object.keys(entry).slice(0, 3)).toEqual(['time', 'level', 'event']);
    expect(entry).toMatchObject({ level: 'info', event: 'account_deleted', userId: 7, photos: 3 });
    expect(new Date(entry.time).toString()).not.toBe('Invalid Date');
  });

  it('writes warnings and errors to the matching console stream', () => {
    expect(capture('warn', () => log.warn('sign_in_locked')).level).toBe('warn');
    expect(capture('error', () => log.error('llm_http_error', { status: 500 }))).toMatchObject({
      level: 'error',
      status: 500,
    });
  });

  it('masks email addresses anywhere in the details', () => {
    const entry = capture('warn', () =>
      log.warn('sign_in_locked', { email: 'sude@example.com', nested: { list: ['x', 'mert@example.com'] } })
    );
    expect(entry.email).toBe('s***@example.com');
    expect(entry.nested.list).toEqual(['x', 'm***@example.com']);
    expect(JSON.stringify(entry)).not.toContain('sude@');
  });

  it('keeps the name, message, code, cause and stack of an error, masked', () => {
    const cause = Object.assign(new Error('connect timeout'), { code: 'UND_ERR_CONNECT_TIMEOUT' });
    // Like the TypeError Node's fetch throws when the connection fails
    const error = Object.assign(new TypeError('fetch failed for ayse@example.com'), { cause });

    const entry = capture('error', () => log.error('llm_request_failed', { error }));
    expect(entry.error).toMatchObject({
      name: 'TypeError',
      message: 'fetch failed for a***@example.com',
      cause: { name: 'Error', message: 'connect timeout', code: 'UND_ERR_CONNECT_TIMEOUT' },
    });
    expect(entry.error.stack).toContain('TypeError');
  });

  it('cuts very deep or long values instead of writing them whole', () => {
    const deep = { a: { b: { c: { d: { e: { f: 'too deep' } } } } } };
    const long = Array.from({ length: 50 }, (_, i) => i);

    const entry = capture('info', () => log.info('test', { deep, long }));
    expect(JSON.stringify(entry.deep)).toContain('[cut]');
    expect(JSON.stringify(entry.deep)).not.toContain('too deep');
    expect(entry.long).toHaveLength(20);
  });
});
