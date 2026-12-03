import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { getPublicMap, projectPlaces } from '@/src/lib/shared-maps';
import { shareTexts } from '@/src/lib/share-texts';

/**
 * The picture a shared map's link shows in WhatsApp, iMessage or Instagram: the map's title next to a
 * drawing of the city with a numbered marker per place, like the city cards in the app.
 */

export const alt = 'A city map on Haritaly';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const CARD = { size: 460, pad: 56 };
const MAX_MARKERS = 20;

const file = (path: string) => readFile(join(process.cwd(), path));

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const [map, regular, semibold, mark, texture] = await Promise.all([
    getPublicMap((await params).slug),
    file('assets/fonts/Inter-Regular.otf'),
    file('assets/fonts/Inter-SemiBold.otf'),
    file('public/haritaly-mark.png'),
    file('public/map-texture.svg'),
  ]);

  const t = shareTexts[map?.language ?? 'en'];
  const title = map ? t.title(map.owner.firstName || map.owner.lastName || null, map.city) : 'Haritaly';
  const subtitle = map ? t.lovedPlaces(map.places.length) : t.ctaTitle;
  const places = map?.places.slice(0, MAX_MARKERS) ?? [];
  const positions = projectPlaces(places, { width: CARD.size, height: CARD.size, pad: CARD.pad, gap: 48 });

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 72px',
          background: '#F7F5F0',
          fontFamily: 'Inter',
          color: '#292D2B',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', width: 560 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, color: '#4E6A55', fontSize: 30, fontWeight: 600 }}>
            {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
            <img src={`data:image/png;base64,${mark.toString('base64')}`} width={48} height={48} style={{ borderRadius: 12 }} />
            Haritaly
          </div>
          <div style={{ marginTop: 44, fontSize: title.length > 26 ? 58 : 66, fontWeight: 600, lineHeight: 1.1, letterSpacing: -1.5 }}>
            {title}
          </div>
          <div style={{ marginTop: 22, fontSize: 32, color: '#666B66' }}>{subtitle}</div>
        </div>

        <div
          style={{
            position: 'relative',
            display: 'flex',
            width: CARD.size,
            height: CARD.size,
            borderRadius: 40,
            overflow: 'hidden',
            background: '#E5E9E0',
            boxShadow: '0 12px 40px rgba(41, 45, 43, 0.12)',
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
          <img
            src={`data:image/svg+xml;base64,${texture.toString('base64')}`}
            width={767}
            height={460}
            style={{ position: 'absolute', left: -153, top: 0 }}
          />
          {places.map((_, i) => (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: (positions[i].x / 100) * CARD.size - 22,
                top: (positions[i].y / 100) * CARD.size - 22,
                width: 44,
                height: 44,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 22,
                border: '3px solid #FBFAF7',
                background: '#5A7060',
                color: '#FDFCF9',
                fontSize: 19,
                fontWeight: 600,
                boxShadow: '0 3px 8px rgba(41, 45, 43, 0.25)',
              }}
            >
              {i + 1}
            </div>
          ))}
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: 'Inter', data: regular, weight: 400, style: 'normal' },
        { name: 'Inter', data: semibold, weight: 600, style: 'normal' },
      ],
    }
  );
}
