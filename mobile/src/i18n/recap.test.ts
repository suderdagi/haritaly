import { describe, expect, it } from 'vitest';
import { en } from './en';
import { tr } from './tr';

const NBSP = ' ';

describe('year in review texts', () => {
  it('names the year from where you stand', () => {
    expect([tr.recap.when(2026, 2026), tr.recap.when(2026, 2027), tr.recap.when(2024, 2026)]).toEqual([
      'Bu yıl',
      'Geçen yıl',
      '2024 yılında',
    ]);
    expect([en.recap.when(2026, 2026), en.recap.when(2026, 2027), en.recap.when(2024, 2026)]).toEqual([
      'This year',
      'Last year',
      'In 2024',
    ]);
  });

  it('opens with how many places and where', () => {
    expect(tr.recap.saved('Bu yıl', 9, 3, null)).toBe(`Bu yıl **9**${NBSP}yer kaydettin, **3**${NBSP}şehirde.`);
    expect(tr.recap.saved('Bu yıl', 2, 1, 'İstanbul')).toBe(`Bu yıl **2**${NBSP}yer kaydettin, hepsi İstanbul’da.`);
    expect(tr.recap.saved('Geçen yıl', 1, 1, 'Paris')).toBe(`Geçen yıl **1**${NBSP}yer kaydettin, Paris’te.`);
    expect(en.recap.saved('This year', 9, 3, null)).toBe(`This year you saved **9**${NBSP}places in **3**${NBSP}cities.`);
    expect(en.recap.saved('Last year', 1, 1, 'Paris')).toBe(`Last year you saved **1**${NBSP}place, in Paris.`);
  });

  it('writes a text to share', () => {
    expect(tr.recap.shareText(2026, 9, 3, null, 'Kadıköy Çarşı')).toBe(
      '2026 yılında Haritaly’de 9 yer kaydettim, 3 şehirde. En çok geri döndüğüm yer: Kadıköy Çarşı.'
    );
    expect(tr.recap.shareText(2026, 2, 1, 'İstanbul', null)).toBe('2026 yılında Haritaly’de 2 yer kaydettim, hepsi İstanbul’da.');
    expect(en.recap.shareText(2026, 1, 1, 'Ankara', null)).toBe('In 2026 I saved 1 place on Haritaly, in Ankara.');
    expect(en.recap.shareText(2026, 4, 0, null, 'Moda')).toBe(
      'In 2026 I saved 4 places on Haritaly. The place I went back to most: Moda.'
    );
  });

  it('counts going back the way people say it', () => {
    expect([1, 2, 5].map(en.recap.visits)).toEqual([
      'You went back to your places once',
      'You went back to your places twice',
      'You went back to your places 5 times',
    ]);
    expect(tr.recap.visits(1)).toBe('Yerlerine 1 kez yine gittin');
  });
});
