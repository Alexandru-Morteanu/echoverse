import { ArrowRight, Building2, Disc3, Mic2 } from 'lucide-react';
import { ButtonLink } from '@/components/ui';
import { DemoLoginButtons } from '@/components/shared/demo-login';

/**
 * Home page — intentionally simple.
 * Animation hooks (issue #49): every animatable block has a `data-animate` attribute
 * ("hero", "hero-item", "card", "section") and lists use `data-animate-stagger`.
 * Add animations on top of these hooks without changing the structure.
 */

const AUDIENCES = [
  { icon: Mic2, title: 'Artiști', text: 'Îți vezi evoluția, găsești evenimente și primești oferte analizate de un agent AI care răspunde în stilul tău.' },
  { icon: Disc3, title: 'Case de discuri', text: 'Descoperi artiști în creștere, cu scor de potrivire și motive clare.' },
  { icon: Building2, title: 'Organizatori', text: 'Primești top 5 artiști potriviți pentru fiecare eveniment și trimiți cereri de ofertă scrise de AI.' },
];

export default function HomePage() {
  return (
    <div className="glow">
      <section data-animate="hero" className="mx-auto flex max-w-3xl flex-col items-center px-4 pt-20 pb-16 text-center sm:px-6 sm:pt-28">
        <p data-animate="hero-item" className="mb-4 text-xs font-medium tracking-[0.2em] text-accent-soft uppercase">HACKSTAGE 2026</p>
        <h1 data-animate="hero-item" className="font-display text-4xl leading-tight font-bold tracking-tight sm:text-6xl">
          Industria muzicală din România, <span className="text-accent-soft">conectată</span>.
        </h1>
        <p data-animate="hero-item" className="mt-5 max-w-xl text-base text-muted sm:text-lg">
          SoundBridge leagă artiștii, casele de discuri și organizatorii de evenimente, de la zilele orașului și nunți la cluburi și festivaluri.
        </p>
        <div data-animate="hero-item" className="mt-8 flex flex-wrap justify-center gap-3">
          <ButtonLink href="/register" size="lg">
            Creează cont <ArrowRight className="size-4" />
          </ButtonLink>
          <ButtonLink href="#demo" variant="outline" size="lg">Vezi demo-ul</ButtonLink>
        </div>
      </section>

      <section data-animate="section" className="mx-auto max-w-5xl px-4 pb-20 sm:px-6">
        <div data-animate-stagger className="grid gap-4 md:grid-cols-3">
          {AUDIENCES.map((a) => (
            <div key={a.title} data-animate="card" className="rounded-3xl border border-line bg-card p-6">
              <span className="flex size-11 items-center justify-center rounded-2xl bg-accent/15 text-accent-soft">
                <a.icon className="size-5" />
              </span>
              <h2 className="mt-4 text-lg font-semibold">{a.title}</h2>
              <p className="mt-1.5 text-sm text-muted">{a.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="demo" data-animate="section" className="mx-auto max-w-3xl scroll-mt-24 px-4 pb-24 text-center sm:px-6">
        <h2 className="font-display text-2xl font-bold sm:text-3xl">Încearcă fără cont</h2>
        <p className="mt-2 text-muted">Trei conturi demonstrative, cu date fictive.</p>
        <div className="mt-6 text-left">
          <DemoLoginButtons layout="row" />
        </div>
      </section>
    </div>
  );
}
