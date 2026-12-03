import Link from 'next/link';
import { site } from '@/src/lib/site';

/** The website around the policies and support pages: the header with the links and the footer. */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="site-header">
        <nav>
          <Link href="/" className="logo">
            Harita<span>ly</span>
          </Link>
          <Link href="/support">Support</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
        </nav>
      </header>
      {children}
      <footer className="site-footer">
        <Link href="/privacy">Privacy Policy</Link>
        <Link href="/terms">Terms of Use</Link>
        <Link href="/support">Support</Link>
        <p>© 2026 {site.developer}</p>
      </footer>
    </>
  );
}
