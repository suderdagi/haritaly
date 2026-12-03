import Link from 'next/link';
import { site } from '@/src/lib/site';

export default function HomePage() {
  return (
    <main className="page">
      <section className="hero">
        <h1>{site.appName}</h1>
        <p>Save the places you love, with notes and photos, and see the ones the people you follow recommend around you.</p>
      </section>

      <section className="features">
        <div>
          <h3>Your map</h3>
          <p className="muted">Save the cafés, parks and restaurants you love, with notes, your favorite dish and photos.</p>
        </div>
        <div>
          <h3>Only your followers</h3>
          <p className="muted">In the app, your places are visible only to you and your followers, and you approve each one. No ads.</p>
        </div>
        <div>
          <h3>Share a city map</h3>
          <p className="muted">Send a link to your map of a city. Friends can open it without the app; private places stay off it.</p>
        </div>
        <div>
          <h3>What friends say</h3>
          <p className="muted">Get a short AI summary of what you and the people you follow wrote about the same place.</p>
        </div>
      </section>

      <p className="muted" style={{ marginTop: 32 }}>
        Questions? Visit <Link href="/support">Support</Link>. Read the <Link href="/privacy">Privacy Policy</Link> and the{' '}
        <Link href="/terms">Terms of Use</Link>.
      </p>
    </main>
  );
}
