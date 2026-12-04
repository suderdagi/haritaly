import { describe, expect, it } from 'vitest';
import { districtOf, mapsLink } from '@/src/lib/share-texts';

describe('district of a place', () => {
  it('is the last part of the address', () => {
    expect(districtOf('Firuzağa Cami Sk. 2, Cihangir', 'İstanbul')).toBe('Cihangir');
    expect(districtOf('Kadıköy', 'İstanbul')).toBe('Kadıköy');
  });

  it('skips the city at the end of the address', () => {
    expect(districtOf('Moda Cd. 12, Kadıköy, İstanbul', 'İstanbul')).toBe('Kadıköy');
    expect(districtOf('Rue de Buci 5, 6e Arrondissement, Paris', 'Paris')).toBe('6e Arrondissement');
    // Spelled without the dotted capital
    expect(districtOf('Moda Cd. 12, Kadıköy, Istanbul', 'İstanbul')).toBe('Kadıköy');
  });

  it('is left out when nothing but a street comes before the city', () => {
    expect(districtOf('Moda Cd. 12, İstanbul', 'İstanbul')).toBeNull();
    expect(districtOf('İstanbul', 'İstanbul')).toBeNull();
    expect(districtOf(null, 'İstanbul')).toBeNull();
    expect(districtOf(' , ', 'İstanbul')).toBeNull();
  });
});

describe('maps link', () => {
  const place = { name: 'Kronotrop & Co', latitude: 41.03, longitude: 28.98 };

  it('opens Apple Maps on Apple devices and Google Maps elsewhere', () => {
    expect(mapsLink(place, 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)')).toBe(
      'https://maps.apple.com/?q=Kronotrop%20%26%20Co&ll=41.03,28.98'
    );
    expect(mapsLink(place, 'Mozilla/5.0 (Linux; Android 15)')).toBe(
      'https://www.google.com/maps/search/?api=1&query=41.03,28.98'
    );
  });
});
