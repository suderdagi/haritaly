import type { Metadata } from 'next';
import { cache } from 'react';
import Link from 'next/link';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { getPublicMap, MapLanguage, projectPlaces, PublicMap } from '@/src/lib/shared-maps';
import { districtOf, mapsLink, shareTexts } from '@/src/lib/share-texts';
import { site } from '@/src/lib/site';
import styles from './map.module.css';

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ lang?: string }>;
};

// Built on every visit: a new place shows up right away, a deleted or hidden one disappears
export const dynamic = 'force-dynamic';

// The link preview and the page need the same map: one database read per visit serves both
const loadMap = cache(getPublicMap);

// The drawing's proportions; markers keep `pad` from its edges and `gap` from each other
const MAP = { width: 400, height: 300, pad: 34, gap: 40 };

const ownerName = (map: PublicMap) => map.owner.firstName || map.owner.lastName || null;
const fullName = (map: PublicMap) => [map.owner.firstName, map.owner.lastName].filter(Boolean).join(' ');

/** The link preview: in the sharer's language, since the app that fetches it sends none of its own. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const map = await loadMap((await params).slug);
  if (!map) return { robots: { index: false, follow: false } };

  const t = shareTexts[map.language];
  const title = t.title(ownerName(map), map.city);
  const description = t.description(
    map.places.map((p) => p.name),
    map.places.length
  );
  return {
    title,
    description,
    // Shared by link only: search engines leave it out
    robots: { index: false, follow: false },
    openGraph: { title, description, type: 'website', siteName: site.appName },
    twitter: { card: 'summary_large_image', title, description },
  };
}

function DishIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M4 1.5v5.2c0 .9.7 1.6 1.5 1.6V14.5M2.5 1.5v4M5.5 1.5v4M11.5 14.5V1.5c-1.7.8-2.5 2.6-2.5 5 0 1.2.8 2 2.5 2" />
    </svg>
  );
}

function DrinkIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M2.5 5.5h8.5v4.2c0 2.1-1.7 3.8-3.8 3.8H6.3c-2.1 0-3.8-1.7-3.8-3.8V5.5zM11 6.8h1.2c1.2 0 2 .9 2 2s-.8 2-2 2H11M5 1.5v2M7.5 1.5v2" />
    </svg>
  );
}

/** A city map someone shared: their places in one city, drawn and listed, readable without the app. */
export default async function SharedMapPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const map = await loadMap(slug);
  if (!map) notFound();

  const { lang } = await searchParams;
  const language: MapLanguage = lang === 'tr' || lang === 'en' ? lang : map.language;
  const t = shareTexts[language];
  const userAgent = (await headers()).get('user-agent') ?? '';
  const positions = projectPlaces(map.places, MAP);
  const reportHref = site.supportEmail
    ? `mailto:${site.supportEmail}?subject=${encodeURIComponent(`Report: shared map ${slug}`)}`
    : '/support';

  return (
    <main className={styles.page} lang={language}>
      <div className={styles.wrap}>
        <Link href="/" className={styles.brand}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/haritaly-mark.png" alt="" width={28} height={28} />
          {site.appName}
        </Link>

        <header className={styles.header}>
          <h1>{t.title(ownerName(map), map.city)}</h1>
          <p className={styles.meta}>
            {[fullName(map), t.places(map.places.length)].filter(Boolean).join(' · ')}
          </p>
          {map.owner.bio ? <p className={styles.bio}>{map.owner.bio}</p> : null}
        </header>

        {map.places.length === 0 ? (
          <section className={styles.empty}>
            <h2>{t.emptyTitle}</h2>
            <p>{t.emptyBody}</p>
          </section>
        ) : (
          <>
            <figure className={styles.map} aria-label={t.mapLabel(map.city)}>
              {map.places.map((place, i) => (
                <a
                  key={i}
                  href={`#place-${i + 1}`}
                  className={styles.pin}
                  style={{ left: `${positions[i].x}%`, top: `${positions[i].y}%` }}
                  aria-label={`${i + 1}. ${place.name}`}
                >
                  {i + 1}
                </a>
              ))}
            </figure>

            <ol className={styles.list}>
              {map.places.map((place, i) => {
                const category = place.category ? t.category[place.category as keyof typeof t.category] : null;
                const where = [category, districtOf(place.address, map.city)].filter(Boolean).join(' · ');
                return (
                  <li key={i} id={`place-${i + 1}`} className={styles.card}>
                    <span className={styles.number} aria-hidden="true">
                      {i + 1}
                    </span>
                    <div className={styles.body}>
                      <h2>{place.name}</h2>
                      {where ? <p className={styles.where}>{where}</p> : null}
                      {place.photo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img className={styles.photo} src={place.photo} alt="" loading="lazy" />
                      ) : null}
                      {place.notes ? <p className={styles.note}>“{place.notes}”</p> : null}
                      {place.favoriteFood || place.favoriteDrink ? (
                        <p className={styles.picks}>
                          {place.favoriteFood ? (
                            <span className={styles.pick} title={t.dish}>
                              <DishIcon />
                              {place.favoriteFood}
                            </span>
                          ) : null}
                          {place.favoriteDrink ? (
                            <span className={styles.pick} title={t.drink}>
                              <DrinkIcon />
                              {place.favoriteDrink}
                            </span>
                          ) : null}
                        </p>
                      ) : null}
                      <a className={styles.maps} href={mapsLink(place, userAgent)} target="_blank" rel="noopener noreferrer">
                        {t.openInMaps} ›
                      </a>
                    </div>
                  </li>
                );
              })}
            </ol>
          </>
        )}

        <section className={styles.cta}>
          <h2>{t.ctaTitle}</h2>
          <p>{t.ctaBody}</p>
          <a className={styles.button} href={site.appStoreUrl ?? '/'}>
            {site.appStoreUrl ? t.ctaAppStore : t.ctaLearnMore}
          </a>
        </section>

        <footer className={styles.footer}>
          <Link href={`?lang=${t.otherLanguage.code}`} lang={t.otherLanguage.code}>
            {t.otherLanguage.label}
          </Link>
          <Link href="/privacy">{t.privacy}</Link>
          <a href={reportHref}>{t.report}</a>
        </footer>
      </div>
    </main>
  );
}
