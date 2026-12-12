import { ArrowRight, Building2, Disc3, MapPin, Mic2, Sparkles, TrendingUp } from 'lucide-react';
import { ButtonLink } from '@/components/ui';
import { DemoLoginButtons } from '@/components/shared/demo-login';
import { listArtists, listEvents, listLabels } from '@/lib/db/queries';
import { EVENT_TYPE_LABEL, type EventType } from '@/lib/types';

const SEGMENTS: { type: EventType; text: string }[] = [
  { type: 'zilele_orasului', text: 'Sute de primării organizează în fiecare vară zilele orașului.' },
  { type: 'corporate', text: 'Petreceri de firmă, gale și team building-uri.' },
  { type: 'privat', text: 'Nunți, botezuri și aniversări — cea mai mare piață ascunsă.' },
  { type: 'club', text: 'Scena live din cluburile marilor orașe.' },
  { type: 'festival', text: 'De la festivaluri mari la cele locale, cu scene multiple.' },
];

export default async function LandingPage() {
  const [artists, events, labels] = await Promise.all([listArtists(), listEvents({ status: 'open' }), listLabels()]);

  return (
    <div className="glow">
      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 pt-14 pb-16 sm:px-6 sm:pt-24">
        <div className="grid items-center gap-12 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-xs font-medium text-accent-soft">
              <Sparkles className="size-3.5" /> Agent AI pentru artiști · construit pentru România
            </div>
            <h1 className="font-display text-4xl leading-[1.05] font-bold tracking-tight sm:text-6xl">
              Industria muzicală din România,{' '}
              <span className="bg-gradient-to-r from-accent-soft via-fuchsia-400 to-sky-400 bg-clip-text text-transparent">conectată</span>.
            </h1>
            <p className="mt-5 max-w-xl text-base text-muted sm:text-lg">
              SoundBridge aduce în același loc artiștii, casele de discuri și organizatorii de evenimente. Iar fiecare artist are un agent AI care
              analizează ofertele și răspunde în stilul lui.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/register" size="lg">
                Creează cont <ArrowRight className="size-4" />
              </ButtonLink>
              <ButtonLink href="#demo" variant="outline" size="lg">Încearcă demo-ul</ButtonLink>
            </div>
            <dl className="mt-10 grid max-w-md grid-cols-3 gap-4">
              {[
                [artists.length, 'artiști'],
                [events.length, 'evenimente deschise'],
                [labels.length, 'case de discuri'],
              ].map(([n, l]) => (
                <div key={l as string}>
                  <dt className="text-2xl font-bold">{n}</dt>
                  <dd className="text-xs text-muted">{l}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Product preview: negotiation card */}
          <div className="relative">
            <div className="absolute -inset-6 rounded-[2rem] bg-accent/20 blur-3xl" />
            <div className="relative space-y-3 rounded-3xl border border-line bg-card/90 p-5 shadow-2xl backdrop-blur">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs text-muted">Ofertă nouă · Zilele Orașului Valea Argintie</div>
                  <div className="text-2xl font-bold">1.200 €</div>
                </div>
                <span className="rounded-full border border-bad/30 bg-bad/10 px-2.5 py-1 text-xs font-medium text-bad">Sub piață</span>
              </div>
              <div>
                <div className="relative mt-2 h-2 rounded-full bg-white/5">
                  <div className="absolute inset-y-0 left-[30%] right-[10%] rounded-full bg-gradient-to-r from-accent/60 to-accent-soft/60" />
                  <div className="absolute -top-1 left-[22%] size-4 rounded-full border-2 border-bg bg-bad" />
                </div>
                <div className="mt-2 flex justify-between text-[11px] text-muted">
                  <span>Interval estimat: 1.500–5.000 €</span>
                  <span className="text-warn">estimare</span>
                </div>
              </div>
              <div className="rounded-2xl border border-line bg-surface p-3 text-sm leading-relaxed text-fg/90">
                Bună! Mulțumesc mult pentru invitație, mă bucur tare că v-ați gândit la mine 😊 Pentru un recital ca ăsta aș propune un onorariu de
                <strong className="text-accent-soft"> 3.300 €</strong>. Dacă vă convine, eu sunt pregătită!
                <div className="mt-1 text-muted">Mara</div>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 text-[11px] text-accent-soft"><Sparkles className="size-3" /> Generat cu AI, în vocea artistului</span>
                <span className="rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-white">Trimite</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Three audiences */}
      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <div className="grid gap-4 md:grid-cols-3">
          {[
            { icon: Mic2, title: 'Artiști', text: 'Growth Score, raport AI, evenimente pe hartă și un agent care negociază ofertele în vocea ta.', items: ['Analiză oferte vs. piață', 'Răspunsuri AI în stilul tău', 'Potriviri cu case de discuri'] },
            { icon: Disc3, title: 'Case de discuri', text: 'Descoperă artiști în creștere, cu scor de potrivire și motive clare.', items: ['Descoperire cu filtre', 'Campanii de recrutare', 'Mesaje directe'] },
            { icon: Building2, title: 'Organizatori', text: 'Booking Match pentru fiecare eveniment și cereri de ofertă scrise de AI.', items: ['Top 5 artiști potriviți', 'Interval de onorariu estimat', 'Aplicații primite'] },
          ].map((c) => (
            <div key={c.title} className="rounded-3xl border border-line bg-card p-6">
              <span className="flex size-11 items-center justify-center rounded-2xl bg-accent/15 text-accent-soft">
                <c.icon className="size-5" />
              </span>
              <h3 className="mt-4 text-lg font-semibold">{c.title}</h3>
              <p className="mt-1.5 text-sm text-muted">{c.text}</p>
              <ul className="mt-4 space-y-1.5 text-sm">
                {c.items.map((i) => (
                  <li key={i} className="flex items-center gap-2 text-fg/85"><span className="size-1.5 rounded-full bg-accent-soft" />{i}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Romanian market */}
      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <div className="rounded-3xl border border-line bg-gradient-to-br from-card to-surface p-6 sm:p-10">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-accent-soft"><MapPin className="size-3.5" /> Construit pentru piața din România</div>
            <h2 className="mt-2 font-display text-2xl font-bold sm:text-3xl">Nu doar festivaluri. Toată piața de evenimente.</h2>
            <p className="mt-2 text-muted">Platformele internaționale ignoră evenimentele care țin în viață artiștii români. Noi pornim de la ele.</p>
          </div>
          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {SEGMENTS.map((s) => (
              <div key={s.type} className="rounded-2xl border border-line bg-bg/40 p-4">
                <div className="font-semibold">{EVENT_TYPE_LABEL[s.type]}</div>
                <p className="mt-1 text-xs text-muted">{s.text}</p>
              </div>
            ))}
          </div>
          <div className="mt-6 flex items-start gap-3 rounded-2xl border border-info/20 bg-info/5 p-4 text-sm">
            <TrendingUp className="mt-0.5 size-4 shrink-0 text-info" />
            <p className="text-fg/85">
              <strong>Radar:</strong> profilurile artiștilor sunt construite din line-up-uri publice de festivaluri și evenimente, deci platforma nu pornește goală.
              Artiștii își <strong>revendică</strong> profilul.
            </p>
          </div>
        </div>
      </section>

      {/* Demo */}
      <section id="demo" className="mx-auto max-w-3xl scroll-mt-24 px-4 pb-24 text-center sm:px-6">
        <h2 className="font-display text-2xl font-bold sm:text-3xl">Încearcă acum, fără cont</h2>
        <p className="mt-2 text-muted">Trei conturi demonstrative, cu date fictive.</p>
        <div className="mt-6 text-left">
          <DemoLoginButtons layout="row" />
        </div>
      </section>
    </div>
  );
}
