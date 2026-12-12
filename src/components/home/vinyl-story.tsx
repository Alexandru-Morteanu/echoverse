'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

/**
 * Scroll story (issue #49). The vinyl animation is a 240-frame image sequence drawn on a canvas
 * according to the scroll position inside a tall pinned section. Both frame sets come from assets/hero.mp4:
 * public/media/vinyl/ (360×640, phones) and public/media/vinyl-hd/ (720×1280, ffmpeg upscale, desktop):
 *   ffmpeg -i assets/hero.mp4 -an -fps_mode passthrough \
 *     -vf "hqdn3d=1.2:1.2:4:4,scale=720:1280:flags=lanczos+accurate_rnd+full_chroma_int,cas=0.65" \
 *     -c:v libwebp -quality 82 -compression_level 6 -preset photo -start_number 0 public/media/vinyl-hd/%03d.webp
 * Two chapters fade in/out at fixed progress ranges: the hero (text left, record right) and
 * "All united in one app" (record left, text right). On desktop the video fills half of the screen and
 * moves from the right half to the left half; on phones it sits under the text.
 * It follows the site theme: full-bleed in dark mode, a rounded card in light mode (the frames are dark).
 */

const FRAMES = 240; // every frame of the 24 fps, 10 s source
const frameUrl = (dir: string, i: number) => `/media/${dir}/${String(i).padStart(3, '0')}.webp`;

// [start, end] of each chapter's fully visible range, in scroll progress 0..1
const CHAPTERS: [number, number][] = [
  [-1, 0.22], // hero
  [0.5, 2], // all united in one app
];
/** Scroll progress that "How it works" jumps to (inside chapter 1's visible range). */
const HOW_IT_WORKS_AT = 0.65;
const SECTION_VH = 320; // section height, in vh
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

      // Video: plays across the whole section.
      const target = clamp((p - 0.02) / 0.96) * (FRAMES - 1);
      frame = reduced ? target : lerp(frame, target, 0.12);
      draw(frame);

      // Panel position (desktop only). The panel is the right half of the screen and x moves it
      // by its own width: 0 = right half, -100 = left half.
      if (desktop.matches) {
        const x = lerp(0, -100, smooth(clamp((p - 0.28) / 0.18)));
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
    <section ref={sectionRef} className="relative" style={{ height: `${SECTION_VH}vh` }} aria-label="SoundBridge">
      {/* Anchor for "How it works": the place in the scroll where chapter 1 is fully visible.
          HomeMotion scrolls in-page anchors with a 72 px offset, added back here. */}
      <div
        id="how-it-works"
        aria-hidden
        className="pointer-events-none absolute inset-x-0 h-px"
        style={{ top: `calc(${HOW_IT_WORKS_AT * (SECTION_VH - 100)}vh + 72px)` }}
      />
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        {/* The record: under the text on phones, half of the screen on desktop.
            On desktop it sits above the chapters, so it wipes over them when it changes sides. */}
        <div ref={stageRef} className="vinyl-stage absolute inset-x-4 top-[52svh] bottom-6 will-change-transform sm:inset-x-6 lg:inset-y-0 lg:right-0 lg:left-1/2 lg:z-10">
          <canvas
            ref={canvasRef}
            width={360}
            height={640}
            aria-hidden
            className="vinyl-canvas hero-video-mask vinyl-panel-in absolute inset-0 h-full w-full object-cover object-[50%_68%] lg:object-center"
          />
          <div ref={fadeLeftRef} aria-hidden className="vinyl-fade pointer-events-none absolute inset-y-0 left-0 hidden w-[14%] bg-linear-to-r from-bg to-transparent lg:block" />
          <div ref={fadeRightRef} aria-hidden className="vinyl-fade pointer-events-none absolute inset-y-0 right-0 hidden w-[14%] bg-linear-to-l from-bg to-transparent lg:block" style={{ opacity: 0 }} />
        </div>

        <div className="relative mx-auto h-full max-w-7xl px-4 sm:px-6">
          {/* 0 · Hero */}
          <div data-chapter="0" className="@container absolute inset-x-4 top-[12svh] sm:inset-x-6 lg:top-1/2 lg:right-[calc(50%+2.5rem)] lg:-translate-y-1/2">
            <h1 className="hero-in text-[length:min(14cqw,8.5rem)] leading-[0.95] font-black tracking-tight uppercase" style={{ animationDelay: '80ms' }}>
              Sound<span className="text-accent">Bridge</span>
            </h1>
            <p className="hero-in mt-4 text-[length:min(6.4cqw,3.25rem)] leading-tight tracking-tight" style={{ animationDelay: '220ms' }}>
              Where talent meets opportunity.
            </p>
            <div className="hero-in mt-8 flex flex-col items-start gap-3 text-base whitespace-nowrap sm:mt-10 sm:flex-row sm:items-center sm:gap-12 sm:text-lg" style={{ animationDelay: '360ms' }}>
              <Link href="/register" className="group inline-flex items-center gap-2 font-medium underline-offset-[6px] hover:text-accent hover:underline">
                Enter the SOUNDBRIDGE world <ArrowRight className="size-4 transition group-hover:translate-x-1" />
              </Link>
              <a href="#how-it-works" className="underline-offset-[6px] hover:text-accent hover:underline">
                How it works
              </a>
            </div>
          </div>

          {/* 1 · All united in one app */}
          <div data-chapter="1" className="absolute inset-x-4 top-[12svh] sm:inset-x-6 lg:top-1/2 lg:left-[calc(50%+2.5rem)] lg:-translate-y-1/2" style={{ opacity: 0 }}>
            <h2 className="text-[clamp(2.6rem,6vw,5.5rem)] leading-[0.95] tracking-tight uppercase">
              All united <span className="block font-extrabold text-accent">in one app.</span>
            </h2>
            <p className="mt-6 max-w-lg text-lg leading-relaxed sm:text-2xl">
              SoundBridge is an AI-powered platform designed to connect artists, record labels and music industry
              professionals through data-driven insights, talent discovery and collaboration opportunities.
            </p>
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
