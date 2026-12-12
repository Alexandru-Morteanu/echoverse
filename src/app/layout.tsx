import type { Metadata, Viewport } from 'next';
import { Inter, Space_Grotesk } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin', 'latin-ext'], variable: '--font-inter' });
const display = Space_Grotesk({ subsets: ['latin', 'latin-ext'], variable: '--font-display' });

export const metadata: Metadata = {
  title: { default: 'SoundBridge — industria muzicală din România, conectată', template: '%s · SoundBridge' },
  description: 'Platformă care conectează artiști, case de discuri și organizatori de evenimente din România, cu un agent AI pentru artiști.',
};

export const viewport: Viewport = { themeColor: '#0b0b10', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ro" className={`${inter.variable} ${display.variable}`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
