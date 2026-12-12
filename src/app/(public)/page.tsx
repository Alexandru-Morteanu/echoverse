import type { CSSProperties } from 'react';
import { DemoLoginButtons } from '@/components/shared/demo-login';
import { HomeMotion } from '@/components/home/home-motion';
import { VinylStory } from '@/components/home/vinyl-story';

/**
 * Home page: the vinyl scroll story (hero + "All united in one app"), then the demo accounts.
 * Motion lives in components/home/home-motion.tsx + globals.css ("Home page motion").
 */

const delay = (ms: number) => ({ '--reveal-delay': `${ms}ms` }) as CSSProperties;

export default function HomePage() {
  return (
    <div className="overflow-x-clip">
      <HomeMotion />

      <VinylStory />

      {/* ---------- Demo ---------- */}
      <section id="demo" className="relative isolate scroll-mt-24 overflow-hidden">
        <div className="pointer-events-none absolute inset-0 -z-10 glow" />
        <div className="mx-auto max-w-4xl px-4 py-24 text-center sm:px-6 sm:py-32">
          <h2 data-reveal="zoom" className="text-[clamp(2.2rem,6vw,4.5rem)] leading-[0.95] font-black tracking-tight uppercase">
            Try it <span className="text-accent">without an account</span>
          </h2>
          <p data-reveal="up" style={delay(120)} className="mt-4 text-muted sm:text-lg">Three demo accounts with fictional data.</p>
          <div data-reveal="up" style={delay(220)} className="mt-10 text-left">
            <DemoLoginButtons layout="row" />
          </div>
        </div>
      </section>
    </div>
  );
}
