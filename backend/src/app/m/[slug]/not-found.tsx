import Link from 'next/link';
import { headers } from 'next/headers';
import { shareTexts } from '@/src/lib/share-texts';
import { site } from '@/src/lib/site';
import styles from './map.module.css';

/** A link to a map that was never shared or isn't anymore. Turkish for Turkish phones, English otherwise. */
export default async function SharedMapNotFound() {
  const turkish = /^tr\b/i.test((await headers()).get('accept-language') ?? '');
  const t = shareTexts[turkish ? 'tr' : 'en'];

  return (
    <main className={styles.page} lang={turkish ? 'tr' : 'en'}>
      <div className={styles.wrap}>
        <Link href="/" className={styles.brand}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/haritaly-mark.png" alt="" width={28} height={28} />
          {site.appName}
        </Link>
        <section className={`${styles.empty} ${styles.gone}`}>
          <h1>{t.goneTitle}</h1>
          <p>{t.goneBody}</p>
        </section>
      </div>
    </main>
  );
}
