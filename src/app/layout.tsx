import type { Metadata, Viewport } from 'next';
import { Inter, Montserrat, Space_Grotesk } from 'next/font/google';
import Script from 'next/script';
import './globals.css';
import { THEME_INIT_SCRIPT } from '@/components/shared/theme-toggle';

const inter = Inter({ subsets: ['latin', 'latin-ext'], variable: '--font-inter' });
const display = Space_Grotesk({ subsets: ['latin', 'latin-ext'], variable: '--font-display' });
const hero = Montserrat({ subsets: ['latin', 'latin-ext'], weight: ['800', '900'], variable: '--font-hero' });

// Absolute base for the link-preview image: the production domain on Vercel, localhost otherwise.
const siteUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  openGraph: { type: 'website', locale: 'ro_RO', siteName: 'SoundBridge' },
  title: { default: 'SoundBridge — industria muzicală din România, conectată', template: '%s · SoundBridge' },
  description: 'Platformă care conectează artiști, case de discuri și organizatori de evenimente din România, cu un agent AI pentru artiști.',
};

export const viewport: Viewport = { themeColor: '#0b0b10', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ro" className={`${inter.variable} ${display.variable} ${hero.variable}`} suppressHydrationWarning>
      <head>
        <Script id="theme-init" strategy="beforeInteractive">{THEME_INIT_SCRIPT}</Script>
      </head>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
