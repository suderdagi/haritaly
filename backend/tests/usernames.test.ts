import { describe, expect, it } from 'vitest';
import { nextFreeUsername, USERNAME_PATTERN, usernameFromName } from '@/src/lib/usernames';

describe('usernames', () => {
  it('are made from the name in plain lowercase letters', () => {
    expect(usernameFromName('Sude', 'Erdağı')).toBe('sudeerdagi');
    expect(usernameFromName('İSMAİL', 'Çelik')).toBe('ismailcelik');
    expect(usernameFromName('Zoë', "O'Neil")).toBe('zoeoneil');
    expect(usernameFromName('Ayşegül', 'Karaosmanoğlu')).toBe('aysegulkaraosman');
  });

  it('fall back to the app name when the name gives too little', () => {
    expect(usernameFromName(null, null)).toBe('haritaly');
    expect(usernameFromName('Al', null)).toBe('haritaly');
    expect(usernameFromName('李', '明')).toBe('haritaly');
  });

  it('get a number when taken', () => {
    expect(nextFreeUsername('sude', new Set())).toBe('sude');
    expect(nextFreeUsername('sude', new Set(['sude', 'sude2', 'sudeerdagi']))).toBe('sude3');
  });

  it('follow the usual rules', () => {
    for (const ok of ['sude', 'sude.erdagi', 'mert_34', '_ayse_', 'abc']) expect(USERNAME_PATTERN.test(ok)).toBe(true);
    for (const bad of ['su', 'Sude', '.sude', 'sude.', 'su..de', 'sude erdagi', 'şule', 'a'.repeat(21), 'sude@x']) {
      expect(USERNAME_PATTERN.test(bad)).toBe(false);
    }
  });
});
