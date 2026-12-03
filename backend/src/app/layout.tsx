import type { Metadata } from 'next';
import { site } from '@/src/lib/site';
import './globals.css';

export const metadata: Metadata = {
  title: { default: site.appName, template: `%s · ${site.appName}` },
  description: 'Save the places you love and see the ones the people you follow recommend.',
};

/** Every page. The website pages add their header and footer in (site)/layout.tsx; shared maps have their own look. */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
