import { describe, expect, it } from 'vitest';
import { genitive } from '@/src/lib/turkish';

describe('genitive', () => {
  it('follows vowel harmony and adds n after a vowel', () => {
    expect(genitive('Sude')).toBe('Sude’nin');
    expect(genitive('Mert')).toBe('Mert’in');
    expect(genitive('Burak')).toBe('Burak’ın');
    expect(genitive('Oğuz')).toBe('Oğuz’un');
    expect(genitive('Gül')).toBe('Gül’ün');
    expect(genitive('Ayşe')).toBe('Ayşe’nin');
  });

  it('reads Turkish capitals and foreign accents the Turkish way', () => {
    expect(genitive('IŞIK')).toBe('IŞIK’ın');
    expect(genitive('İlker')).toBe('İlker’in');
    expect(genitive('Renée')).toBe('Renée’nin');
  });
});
