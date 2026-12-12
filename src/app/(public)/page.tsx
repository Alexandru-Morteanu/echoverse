import type { CSSProperties } from 'react';
import { Building2, Disc3, MessageSquareText, Mic2, Sparkles, Target } from 'lucide-react';
import { DemoLoginButtons } from '@/components/shared/demo-login';
import { HomeMotion } from '@/components/home/home-motion';
import { VinylStory } from '@/components/home/vinyl-story';

/**
 * Home page (issue #49): vinyl scroll story, big headings, horizontal scroll bands and left/right reveals.
 * Motion lives in components/home/home-motion.tsx + globals.css ("Home page motion").
 */

const delay = (ms: number) => ({ '--reveal-delay': `${ms}ms` }) as CSSProperties;

const BAND_1 = ['Artiști', 'Zilele orașului', 'Case de discuri', 'Festivaluri', 'Nunți', 'Cluburi', 'Corporate', 'Organizatori'];
const BAND_2 = ['Booking Match', 'Negociere AI', 'Growth Score', 'Radar', 'Contraofertă', 'Hartă', 'Campanii', 'Raport AI'];

const AUDIENCES = [
  {
    n: '01', icon: Mic2, title: 'Artiști', lead: 'Crești. Și știi cât valorezi.',
    text: 'Îți vezi evoluția, găsești evenimente pe hartă și primești oferte analizate de un agent AI care îți răspunde în stilul tău.',
    points: ['Growth Score și raport AI', 'Analiza fiecărei oferte', 'Răspunsuri în vocea ta'],
  },
  {
    n: '02', icon: Disc3, title: 'Case de discuri', lead: 'Talentul, înainte să-l vadă toți.',
    text: 'Descoperi artiști în creștere, cu scor de potrivire și motive clare, apoi lansezi campanii la care artiștii aplică direct.',
    points: ['Scor de potrivire explicat', 'Comparații între artiști', 'Campanii cu aplicații'],
  },
  {
    n: '03', icon: Building2, title: 'Organizatori', lead: 'Artistul potrivit, la bugetul tău.',
    text: 'De la zilele orașului la festivaluri: primești top 5 artiști pentru fiecare eveniment și trimiți cereri de ofertă scrise de AI.',
    points: ['Top 5 artiști pe eveniment', 'Onorarii estimate pe piață', 'Cereri de ofertă scrise de AI'],
  },
];

const STEPS = [
  { icon: Target, title: 'Booking Match', text: 'Organizatorul primește artiștii potriviți, cu scor și motive.' },
  { icon: Sparkles, title: 'Cere ofertă', text: 'AI-ul scrie cererea; organizatorul o editează și o trimite.' },
  { icon: MessageSquareText, title: 'Negociere', text: 'Artistul vede dacă oferta e corectă și răspunde cu o contraofertă.' },
];

function Band({ words, dir }: { words: string[]; dir: 'left' | 'right' }) {
  const row = [...words, ...words, ...words];
  return (
    <div className="overflow-hidden py-3 sm:py-5">
      <div data-marquee={dir} className="flex w-max items-center gap-6 whitespace-nowrap sm:gap-10">
        {row.map((w, i) => (
          <span key={i} className="flex items-center gap-6 sm:gap-10">
            <span className={`font-hero text-4xl font-black uppercase sm:text-7xl ${i % 2 ? 'text-outline' : 'text-fg'}`}>{w}</span>
            <span className="text-3xl text-accent sm:text-6xl">/</span>
          </span>
        ))}
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <div className="overflow-x-clip">
      <HomeMotion />

      <VinylStory />

      {/* ---------- Scroll bands ---------- */}
      <section aria-hidden className="border-y border-line/60 bg-surface/40 py-4 sm:py-8">
        <Band words={BAND_1} dir="left" />
        <Band words={BAND_2} dir="right" />
      </section>

      {/* ---------- Statement ---------- */}
      <section className="mx-auto max-w-7xl px-4 pt-24 pb-10 sm:px-6 sm:pt-36">
        <p data-reveal="up" className="mb-6 font-mono text-xs tracking-[0.25em] text-accent-soft uppercase">01 · Ideea</p>
        <h2 className="font-hero text-[clamp(2.6rem,8vw,7rem)] leading-[0.92] font-black uppercase">
          <span data-reveal="left" className="block">Un singur loc.</span>
          <span data-reveal="right" className="block text-muted" style={delay(120)}>Trei roluri.</span>
          <span data-reveal="left" className="block text-accent" style={delay(240)}>O industrie.</span>
        </h2>
      </section>

      {/* ---------- Audiences, alternating left/right ---------- */}
      <section className="mx-auto max-w-7xl space-y-20 px-4 py-16 sm:space-y-32 sm:px-6 sm:py-24">
        {AUDIENCES.map((a, i) => {
          const flip = i % 2 === 1;
          return (
            <div key={a.title} className="grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
              <div data-reveal={flip ? 'right' : 'left'} className={flip ? 'lg:order-2' : ''}>
                <span className="font-hero text-7xl font-black text-outline sm:text-9xl">{a.n}</span>
                <h3 className="mt-2 font-hero text-4xl font-black uppercase sm:text-6xl">{a.title}</h3>
                <p className="mt-3 text-xl font-semibold text-accent-soft sm:text-2xl">{a.lead}</p>
                <p className="mt-4 max-w-lg text-base text-muted sm:text-lg">{a.text}</p>
              </div>
              <div data-reveal={flip ? 'left' : 'right'} style={delay(150)} className={flip ? 'lg:order-1' : ''}>
                <div className="relative overflow-hidden rounded-[2rem] border border-line bg-card p-6 sm:p-10">
                  <div className="absolute -top-16 -right-16 size-56 rounded-full bg-accent/20 blur-3xl" />
                  <span className="relative flex size-14 items-center justify-center rounded-2xl bg-accent/15 text-accent-soft">
                    <a.icon className="size-7" />
                  </span>
                  <ul className="relative mt-8 space-y-4">
                    {a.points.map((p) => (
                      <li key={p} className="flex items-center gap-3 border-b border-line/60 pb-4 text-base font-medium last:border-0 last:pb-0 sm:text-lg">
                        <span className="size-2 shrink-0 rounded-full bg-accent" /> {p}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          );
        })}
      </section>

      {/* ---------- How it works ---------- */}
      <section className="border-t border-line/60 bg-surface/40">
        <div className="mx-auto max-w-7xl px-4 py-24 sm:px-6 sm:py-32">
          <p data-reveal="up" className="mb-6 font-mono text-xs tracking-[0.25em] text-accent-soft uppercase">02 · Cum funcționează</p>
          <h2 className="font-hero text-[clamp(2.4rem,7vw,6rem)] leading-[0.92] font-black uppercase">
            <span data-reveal="right" className="block">De la potrivire</span>
            <span data-reveal="left" className="block text-muted" style={delay(120)}>la contract.</span>
          </h2>
          <div className="mt-14 grid gap-4 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <div key={s.title} data-reveal="up" style={delay(i * 140)} className="rounded-3xl border border-line bg-card p-6 sm:p-8">
                <div className="flex items-center justify-between">
                  <span className="flex size-11 items-center justify-center rounded-2xl bg-accent/15 text-accent-soft">
                    <s.icon className="size-5" />
                  </span>
                  <span className="font-mono text-xs text-subtle">0{i + 1}</span>
                </div>
                <h3 className="mt-6 font-hero text-2xl font-black uppercase">{s.title}</h3>
                <p className="mt-2 text-sm text-muted sm:text-base">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Demo ---------- */}
      <section id="demo" className="relative isolate scroll-mt-24 overflow-hidden">
        <div className="pointer-events-none absolute inset-0 -z-10 glow" />
        <div className="mx-auto max-w-4xl px-4 py-24 text-center sm:px-6 sm:py-32">
          <h2 data-reveal="zoom" className="font-hero text-[clamp(2.4rem,7vw,5.5rem)] leading-[0.92] font-black uppercase">
            Încearcă <span className="text-accent">fără cont</span>
          </h2>
          <p data-reveal="up" style={delay(120)} className="mt-4 text-muted sm:text-lg">Trei conturi demonstrative, cu date fictive.</p>
          <div data-reveal="up" style={delay(220)} className="mt-10 text-left">
            <DemoLoginButtons layout="row" />
          </div>
        </div>
      </section>
    </div>
  );
}
