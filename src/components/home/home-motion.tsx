'use client';

import { useEffect } from 'react';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

/**
 * Home page motion (issue #49), no visual output of its own.
 * - Smooth scroll (Lenis).
 * - [data-reveal="left|right|up"]: slides in when it enters the viewport (CSS in globals.css).
 * - [data-marquee="left|right"]: moves horizontally with the scroll position.
 * - [data-parallax="0.15"]: moves vertically at a fraction of the scroll speed.
 * Everything is skipped when the user prefers reduced motion.
 */
export function HomeMotion() {
  useEffect(() => {
    const root = document.documentElement;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      root.classList.add('motion-off');
      return;
    }
    root.classList.add('motion-on');

    const reveals = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add('is-in');
            io.unobserve(e.target);
          }
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px -8% 0px' },
    );
    reveals.forEach((el) => io.observe(el));

    const marquees = Array.from(document.querySelectorAll<HTMLElement>('[data-marquee]'));
    const parallax = Array.from(document.querySelectorAll<HTMLElement>('[data-parallax]'));
    const update = () => {
      const vh = window.innerHeight;
      for (const el of marquees) {
        const r = el.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 200) continue;
        const progress = (vh - r.top) / (vh + r.height); // 0 → 1 while it crosses the screen
        const dir = el.dataset.marquee === 'right' ? 1 : -1;
        const travel = window.innerWidth * 0.18; // gentle: ~18% of the screen while the band crosses it
        const base = dir === 1 ? -travel : 0;
        el.style.transform = `translate3d(${base + dir * progress * travel}px,0,0)`;
      }
      for (const el of parallax) {
        const r = el.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 200) continue;
        const speed = Number(el.dataset.parallax) || 0.15;
        const offset = (r.top + r.height / 2 - vh / 2) * -speed;
        el.style.transform = `translate3d(0,${offset}px,0)`;
      }
    };

    const lenis = new Lenis({ duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)) });
    lenis.on('scroll', update);
    let raf = requestAnimationFrame(function loop(time) {
      lenis.raf(time);
      raf = requestAnimationFrame(loop);
    });
    update();
    window.addEventListener('resize', update);

    // In-page anchors (#demo) through Lenis so they stay smooth.
    const onClick = (ev: MouseEvent) => {
      const a = (ev.target as HTMLElement).closest('a[href^="#"]');
      if (!a) return;
      const target = document.querySelector(a.getAttribute('href')!);
      if (!target) return;
      ev.preventDefault();
      lenis.scrollTo(target as HTMLElement, { offset: -72 });
    };
    document.addEventListener('click', onClick);

    return () => {
      cancelAnimationFrame(raf);
      lenis.destroy();
      io.disconnect();
      window.removeEventListener('resize', update);
      document.removeEventListener('click', onClick);
      root.classList.remove('motion-on');
    };
  }, []);

  return null;
}
