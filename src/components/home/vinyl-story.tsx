'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { ArrowDown, ArrowRight } from 'lucide-react';

/**
 * Scroll story (issue #49). The vinyl animation is a 240-frame image sequence drawn on a canvas
 * according to the scroll position inside a tall pinned section. Both frame sets come from assets/hero.mp4:
 * public/media/vinyl/ (360×640, phones) and public/media/vinyl-hd/ (720×1280, ffmpeg upscale, desktop):
 *   ffmpeg -i assets/hero.mp4 -an -fps_mode passthrough \
 *     -vf "hqdn3d=1.2:1.2:4:4,scale=720:1280:flags=lanczos+accurate_rnd+full_chroma_int,cas=0.65" \
 *     -c:v libwebp -quality 82 -compression_level 6 -preset photo -start_number 0 public/media/vinyl-hd/%03d.webp
 * Chapters fade in/out at fixed progress ranges. On desktop the video fills half of the screen and moves
 * right half → left half → center.
 */

const FRAMES = 240; // every frame of the 24 fps, 10 s source
const frameUrl = (dir: string, i: number) => `/media/${dir}/${String(i).padStart(3, '0')}.webp`;

// [start, end] of each chapter's fully visible range, in scroll progress 0..1
const CHAPTERS: [number, number][] = [
  [-1, 0.1], // hero
  [0.2, 0.36],
  [0.46, 0.62],
  [0.74, 2],
];
const FADE = 0.07;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t: number) => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** 0 before, ramps to 1 at start, 1 until end, ramps back to 0 after end. Returns [visibility, side] (side -1 before, +1 after). */
function visibility(p: number, [s, e]: [number, number]): [number, number] {
  if (p < s) return [smooth(clamp(1 - (s - p) / FADE)), -1];
  if (p > e) return [smooth(clamp(1 - (p - e) / FADE)), 1];
  return [1, 0];
}

export function VinylStory() {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fadeLeftRef = useRef<HTMLDivElement>(null);
  const fadeRightRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current!;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d')!;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const desktop = window.matchMedia('(min-width: 1024px)');
    const dir = desktop.matches ? 'vinyl-hd' : 'vinyl'; // the half-screen panel needs the upscaled frames
    const chapters = Array.from(section.querySelectorAll<HTMLElement>('[data-chapter]'));

    const images: HTMLImageElement[] = [];
    const loaded: boolean[] = new Array(FRAMES).fill(false);
    let drawn = -1;
    const nearestLoaded = (i: number) => {
      let k = i;
      while (k > 0 && !loaded[k]) k--;
      return loaded[k] ? k : -1;
    };
    /** Draws a fractional frame: frame k, then frame k+1 cross-faded on top by the fraction. */
    const draw = (pos: number) => {
      if (Math.abs(pos - drawn) < 0.02) return;
      const k = nearestLoaded(Math.floor(pos));
      if (k < 0) return;
      const img = images[k]!;
      if (canvas.width !== img.naturalWidth) {
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
      }
      ctx.globalAlpha = 1;
      ctx.drawImage(img, 0, 0);
      const f = pos - Math.floor(pos);
      const next = k + 1;
      if (k === Math.floor(pos) && f > 0.02 && next < FRAMES && loaded[next]) {
        ctx.globalAlpha = f;
        ctx.drawImage(images[next]!, 0, 0);
        ctx.globalAlpha = 1;
      }
      drawn = pos;
    };
    // Load the first frame first, then the rest in order.
    for (let i = 0; i < FRAMES; i++) {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        loaded[i] = true;
        if (i === 0) draw(0);
      };
      images.push(img);
    }
    images[0]!.src = frameUrl(dir, 0);
    const rest = () => images.forEach((img, i) => i > 0 && (img.src = frameUrl(dir, i)));
    if ('requestIdleCallback' in window) window.requestIdleCallback(rest);
    else setTimeout(rest, 200);

    let frame = 0; // smoothed frame position
    let raf = 0;
    let stopped = false;
    const tick = () => {
      // React detaches refs before the effect cleanup runs: stop as soon as the section is gone.
      const stage = stageRef.current;
      if (stopped || !stage || !section.isConnected) return;
      raf = requestAnimationFrame(tick);
      const r = section.getBoundingClientRect();
      const vh = window.innerHeight;
      if (r.bottom < 0 || r.top > vh) return;
      const p = clamp(-r.top / (r.height - vh));

      // Video: plays across 6%–94% of the section.
      const target = clamp((p - 0.06) / 0.88) * (FRAMES - 1);
      frame = reduced ? target : lerp(frame, target, 0.12);
      draw(frame);

      // Panel position (desktop only). The panel is the right half of the screen and x moves it
      // by its own width: 0 = right half, -100 = left half, -50 = center.
      if (desktop.matches) {
        const toLeft = smooth(clamp((p - 0.36) / 0.1));
        const toCenter = smooth(clamp((p - 0.62) / 0.12));
        const x = lerp(lerp(0, -100, toLeft), -50, toCenter);
        stage.style.transform = `translate3d(${x}%,0,0)`;
        // Soften only the edges that face the page, not the ones on the screen edge.
        fadeLeftRef.current?.style.setProperty('opacity', String(clamp((x + 100) / 50)));
        fadeRightRef.current?.style.setProperty('opacity', String(clamp(-x / 50)));
      } else {
        stage.style.transform = '';
      }

      chapters.forEach((el, i) => {
        const [v, side] = visibility(p, CHAPTERS[i]!);
        el.style.opacity = String(v);
        el.style.transform = `translate3d(0,${(1 - v) * side * -48}px,0)`;
        el.style.pointerEvents = v > 0.5 ? 'auto' : 'none';
        el.style.visibility = v < 0.01 ? 'hidden' : 'visible';
      });
      if (barRef.current) barRef.current.style.transform = `scaleX(${p})`;
    };
    raf = requestAnimationFrame(tick);
    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section ref={sectionRef} className="theme-dark relative h-[560vh]" aria-label="SoundBridge">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        {/* The record: full screen behind the text on phones, half of the screen on desktop.
            On desktop it sits above the side chapters, so it wipes over them when it changes sides. */}
        <div ref={stageRef} className="absolute inset-0 will-change-transform lg:left-1/2 lg:z-10">
          <canvas
            ref={canvasRef}
            width={360}
            height={640}
            aria-hidden
            className="hero-video-mask vinyl-panel-in absolute inset-0 h-full w-full object-cover opacity-45 lg:opacity-100"
          />
          <div ref={fadeLeftRef} aria-hidden className="pointer-events-none absolute inset-y-0 left-0 hidden w-[14%] bg-linear-to-r from-bg to-transparent lg:block" />
          <div ref={fadeRightRef} aria-hidden className="pointer-events-none absolute inset-y-0 right-0 hidden w-[14%] bg-linear-to-l from-bg to-transparent lg:block" style={{ opacity: 0 }} />
        </div>

        <div className="relative mx-auto h-full max-w-7xl px-4 sm:px-6">
          {/* 0 · Hero */}
          <div data-chapter="0" className="@container absolute inset-x-4 top-[14svh] sm:inset-x-6 lg:top-1/2 lg:right-[calc(50%+2.5rem)] lg:-translate-y-1/2">
            <div className="lg:-translate-y-0">
              <p className="hero-in mb-5 font-mono text-xs tracking-[0.25em] text-accent-soft uppercase">HACKSTAGE 2026 · Entertainment 2.0</p>
              <h1 className="font-hero leading-[0.88] font-black tracking-tight uppercase">
                <span className="hero-in block text-[clamp(3.6rem,12vw,10rem)] lg:text-[length:min(22cqw,10rem)]" style={{ animationDelay: '80ms' }}>Sound</span>
                <span className="hero-in block text-[clamp(3.6rem,12vw,10rem)] lg:text-[length:min(22cqw,10rem)] text-accent" style={{ animationDelay: '180ms' }}>Bridge</span>
              </h1>
              <p className="hero-in mt-6 font-hero text-2xl leading-tight font-extrabold uppercase sm:text-4xl" style={{ animationDelay: '300ms' }}>
                The talent. The stage. <span className="text-muted">The deal.</span>
              </p>
              <p className="hero-in mt-5 max-w-xl text-base text-muted sm:text-lg" style={{ animationDelay: '400ms' }}>
                Romania’s music industry, connected: artists, labels and organizers, from town festivals and weddings to clubs and festivals.
              </p>
              <div className="hero-in mt-8 flex flex-col items-start gap-3 text-base whitespace-nowrap sm:flex-row sm:items-center sm:gap-12 sm:text-lg" style={{ animationDelay: '500ms' }}>
                <Link href="/register" className="group inline-flex items-center gap-2 font-medium underline-offset-[6px] hover:text-accent-soft hover:underline">
                  Enter the SOUNDBRIDGE world <ArrowRight className="size-4 transition group-hover:translate-x-1" />
                </Link>
                <a href="#how-it-works" className="underline-offset-[6px] hover:text-accent-soft hover:underline">
                  How it works
                </a>
              </div>
              <p className="hero-in mt-12 flex items-center gap-2 font-mono text-[11px] tracking-[0.2em] text-subtle uppercase" style={{ animationDelay: '700ms' }}>
                <ArrowDown className="size-3.5 animate-bounce" /> Scroll the story
              </p>
            </div>
          </div>

          {/* 1 · left */}
          <div data-chapter="1" className="absolute inset-x-4 bottom-[14svh] sm:inset-x-6 lg:top-1/2 lg:right-[calc(50%+2.5rem)] lg:bottom-auto lg:-translate-y-1/2" style={{ opacity: 0 }}>
            <p className="mb-4 font-mono text-xs tracking-[0.25em] text-accent-soft uppercase">01 · The artist</p>
            <h2 className="font-hero text-[clamp(2.6rem,6.5vw,6rem)] leading-[0.92] font-black uppercase">
              Every artist <span className="text-accent">has a story.</span>
            </h2>
            <p className="mt-5 max-w-md text-base text-muted sm:text-lg">Listeners, releases, live shows. SoundBridge turns them into one Growth Score.</p>
          </div>

          {/* 2 · right */}
          <div data-chapter="2" className="absolute inset-x-4 bottom-[14svh] sm:inset-x-6 lg:top-1/2 lg:left-[calc(50%+2.5rem)] lg:bottom-auto lg:-translate-y-1/2 lg:text-right" style={{ opacity: 0 }}>
            <p className="mb-4 font-mono text-xs tracking-[0.25em] text-accent-soft uppercase">02 · The stage</p>
            <h2 className="font-hero text-[clamp(2.6rem,6.5vw,6rem)] leading-[0.92] font-black uppercase">
              Every stage <span className="text-accent">needs a sound.</span>
            </h2>
            <p className="mt-5 max-w-md text-base text-muted sm:text-lg lg:ml-auto">Town halls, festivals, clubs, weddings and corporate events get their top 5 matching artists, with estimated fees.</p>
          </div>

          {/* 3 · center */}
          <div data-chapter="3" className="absolute inset-x-4 bottom-[10svh] z-20 text-center sm:inset-x-6" style={{ opacity: 0 }}>
            <p className="mb-4 font-mono text-xs tracking-[0.25em] text-accent-soft uppercase">03 · The deal</p>
            <h2 className="font-hero text-[clamp(2.6rem,7vw,6.5rem)] leading-[0.92] font-black uppercase drop-shadow-[0_8px_30px_rgba(0,0,0,0.9)]">
              We put them <span className="text-accent">on the same record.</span>
            </h2>
          </div>
        </div>

        {/* Progress */}
        <div className="absolute inset-x-0 bottom-0 z-20 h-0.5 bg-line/50">
          <div ref={barRef} className="h-full origin-left scale-x-0 bg-accent" />
        </div>
      </div>
    </section>
  );
}
