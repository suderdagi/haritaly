import { describe, expect, it } from 'vitest';
import { accusative, capitalizeTr, genitive, locative, lowerTr, pluralPossessive, upperTr } from './turkish';

describe('Turkish suffixes', () => {
  it('writes "of" after a name', () => {
    expect(['Mert', 'Ayşe', 'Burak', 'Oğuz', 'Gül', 'Zeynep'].map(genitive)).toEqual([
      'Mert’in',
      'Ayşe’nin',
      'Burak’ın',
      'Oğuz’un',
      'Gül’ün',
      'Zeynep’in',
    ]);
    // A foreign accent counts as its plain vowel; a username without vowels reads as ending in "e"
    expect(genitive('José')).toBe('José’nin');
    expect(genitive('brk')).toBe('brk’in');
  });

  it('writes the object form', () => {
    expect(['Mert', 'Ayşe', 'Burak', 'Oğuz', 'Mert Kaya'].map(accusative)).toEqual([
      'Mert’i',
      'Ayşe’yi',
      'Burak’ı',
      'Oğuz’u',
      'Mert Kaya’yı',
    ]);
  });

  it('writes "in" after a place, hardening after voiceless consonants', () => {
    expect(
      ['İstanbul', 'İzmir', 'Ankara', 'Kayseri', 'Elazığ', 'Rize', 'Köln', 'Bodrum'].map(locative)
    ).toEqual(['İstanbul’da', 'İzmir’de', 'Ankara’da', 'Kayseri’de', 'Elazığ’da', 'Rize’de', 'Köln’de', 'Bodrum’da']);
    expect(['Paris', 'New York', 'Muş', 'Sivas', 'Tokat', 'Zürich', 'Bitlis'].map(locative)).toEqual([
      'Paris’te',
      'New York’ta',
      'Muş’ta',
      'Sivas’ta',
      'Tokat’ta',
      'Zürich’te',
      'Bitlis’te',
    ]);
  });

  it('adds "your" and "their" to plural nouns', () => {
    expect(pluralPossessive('kafeler', 'you')).toBe('kafelerin');
    expect(pluralPossessive('kafeler', 'they')).toBe('kafeleri');
    expect(pluralPossessive('restoranlar', 'you')).toBe('restoranların');
    expect(pluralPossessive('parklar', 'they')).toBe('parkları');
  });
});

describe('Turkish letter case', () => {
  it('keeps the dotted and dotless i apart', () => {
    expect(lowerTr('IŞIK İZMİR')).toBe('ışık izmir');
    expect(upperTr('istanbul ılıca')).toBe('İSTANBUL ILICA');
    expect(capitalizeTr('izmir')).toBe('İzmir');
  });
});
