"use client";

import { useEffect, useRef } from "react";
import type { MotionValue } from "motion/react";
import { clamp, easeInOut } from "@/lib/math";

interface Particle {
  fx: number;
  fy: number;
  tx: number;
  ty: number;
  delay: number;
  ox: number;
  oy: number;
  px: number;
  py: number;
  pr: number;
  pg: number;
  pb: number;
  delay2: number;
}

interface ParticleStageProps {
  /** Scroll morph progress, 0 (dots above the fold) to 1 (title formed). */
  progress: MotionValue<number>;
  /** 0 to 1 fade-in of the starting shape (the word the dots grow out of). */
  reveal: MotionValue<number>;
  /** 0 to 1: the title dissolves into the photo. */
  photo: MotionValue<number>;
  photoSrc: string;
  /** The word the dots start as. Without it they fall from above the fold. */
  lead: { text: string; size: number } | null;
  text: string;
}

// A little extra contrast so features separate cleanly at small dot sizes.
// Dark theme: tone the portrait down so it isn't glaring against the page.
const DARK_PHOTO_GAIN = 0.62;
const boost = (v: number) => Math.min(255, Math.max(0, (v - 128) * 1.3 + 128));

function parseRgb(color: string): [number, number, number] {
  const m = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : [255, 255, 255];
}

/**
 * Scroll-driven canvas: pixel dots start above the viewport and, as the
 * morph progress rises, fall and settle into the lettering of `text`.
 */
export function ParticleStage({ progress, reveal, photo, photoSrc, lead, text }: ParticleStageProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let particles: Particle[] = [];
    let width = 0;
    let height = 0;
    let dotSize = 3;
    let photoDot = 2;
    let photoImg: HTMLImageElement | null = null;
    let fg: [number, number, number] = [255, 255, 255];
    let visible = true;
    let raf = 0;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mouse = { x: -9999, y: -9999 };
    // Click shockwaves: a ring that travels outward and pushes the dots it passes.
    const shocks: { x: number; y: number; t0: number }[] = [];
    const GRAVITY_R = 130;
    const SHOCK_SPEED = 0.9; // px per ms
    const SHOCK_LIFE = 900; // ms

    // Same seed on every build: rebuilding (resize, theme switch) lays the dots out
    // identically, so nothing reshuffles or twinkles.
    const seededRandom = () => {
      let seed = 0x9e3779b9;
      return () => {
        seed = (seed + 0x6d2b79f5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    };
    let builtW = 0;
    let builtH = 0;

    const build = () => {
      const random = seededRandom();
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      if (!width || !height) return;
      builtW = width;
      builtH = height;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fg = parseRgb(getComputedStyle(canvas).color);

      const compact = width < 640;
      const words = text.split(" ");
      const lines =
        compact && words.length > 1
          ? [
              words.slice(0, Math.ceil(words.length / 2)).join(" "),
              words.slice(Math.ceil(words.length / 2)).join(" "),
            ]
          : [text];
      const family = getComputedStyle(document.body).fontFamily;
      const tc = document.createElement("canvas");
      tc.width = Math.round(width);
      tc.height = Math.round(height);
      const tctx = tc.getContext("2d", { willReadFrequently: true })!;
      let fontSize = Math.min(width * 0.14, 168);
      tctx.font = `700 ${fontSize}px ${family}`;
      const widest = Math.max(...lines.map((l) => tctx.measureText(l).width));
      const maxW = width * (compact ? 0.88 : 0.82);
      if (widest > maxW) fontSize *= maxW / widest;
      tctx.font = `700 ${fontSize}px ${family}`;
      tctx.textAlign = "center";
      tctx.textBaseline = "middle";
      tctx.fillStyle = "#fff";
      const centerY = height * (compact ? 0.26 : 0.28);
      const lineH = fontSize * 1.05;
      lines.forEach((l, i) => {
        tctx.fillText(l, width / 2, centerY + (i - (lines.length - 1) / 2) * lineH);
      });

      // Regular pixel grid over the lettering.
      const cell = Math.max(compact ? 2 : 3, Math.round(fontSize / 52));
      dotSize = cell - 0.6;
      const tdata = tctx.getImageData(0, 0, tc.width, tc.height).data;
      const targets: [number, number][] = [];
      for (let y = 0; y < tc.height; y += cell) {
        for (let x = 0; x < tc.width; x += cell) {
          const cx = Math.min(x + (cell >> 1), tc.width - 1);
          const cy = Math.min(y + (cell >> 1), tc.height - 1);
          if (tdata[(cy * tc.width + cx) * 4 + 3] > 128) targets.push([x, y]);
        }
      }

      // Starting shape: the lead word, centred where it lands on screen.
      // Without one, dots start scattered above the fold.
      let starts: { x: number; y: number }[] = [];
      if (lead && lead.size > 0) {
        const lc = document.createElement("canvas");
        lc.width = Math.round(width);
        lc.height = Math.round(height);
        const lctx = lc.getContext("2d", { willReadFrequently: true })!;
        lctx.font = `600 ${lead.size}px ${family}`;
        lctx.textAlign = "center";
        lctx.textBaseline = "middle";
        lctx.fillStyle = "#fff";
        lctx.fillText(lead.text, width / 2, centerY);
        const ldata = lctx.getImageData(0, 0, lc.width, lc.height).data;
        const lcell = Math.max(2, Math.round(lead.size / 22));
        for (let y = 0; y < lc.height; y += lcell) {
          for (let x = 0; x < lc.width; x += lcell) {
            if (ldata[(y * lc.width + x) * 4 + 3] > 128) starts.push({ x, y });
          }
        }
      }
      if (!starts.length) {
        starts = targets.map(() => ({
          x: random() * width,
          y: -20 - random() * height * 0.7,
        }));
      } else {
        starts = targets.map((_, i) => {
          const st = starts[i % starts.length];
          return { x: st.x + (random() - 0.5) * 2, y: st.y + (random() - 0.5) * 2 };
        });
      }
      starts.sort((a, b) => a.x - b.x);
      targets.sort((a, b) => a[0] - b[0]);
      particles = targets.map((t, i) => ({
        fx: starts[i].x,
        fy: starts[i].y,
        tx: t[0],
        ty: t[1],
        delay: random() * 0.4,
        ox: 0,
        oy: 0,
        px: t[0],
        py: t[1],
        pr: 255,
        pg: 255,
        pb: 255,
        delay2: random() * 0.4,
      }));

      // Final shape: the photo, sampled on a grid with about one cell per dot.
      if (photoImg && photoImg.width) {
        const aspect = photoImg.width / photoImg.height;
        // Everything wider than a phone: portrait in the left column, text on the right.
        // Phones: portrait on top, text underneath.
        const wide = width >= 640;
        let ph = height * (wide ? 0.76 : 0.36);
        let pw = ph * aspect;
        const maxW = wide ? width * 0.4 : width * 0.8;
        if (pw > maxW) {
          pw = maxW;
          ph = pw / aspect;
        }
        const px0 = wide ? width * 0.26 - pw / 2 : (width - pw) / 2;
        const py0 = wide ? (height - ph) / 2 + height * 0.02 : height * 0.13;
        // Same dot density in both themes (~14k dots); the contrast boost below is light-only.
        const light = document.documentElement.classList.contains("light");
        const step = Math.max(
          3,
          Math.round(Math.sqrt((pw * ph) / Math.max(particles.length, 14000)))
        );
        photoDot = Math.max(2, step * 0.36);
        const cw = Math.max(1, Math.round(pw / step));
        const ch = Math.max(1, Math.round(ph / step));
        const oc = document.createElement("canvas");
        oc.width = cw;
        oc.height = ch;
        const octx = oc.getContext("2d", { willReadFrequently: true })!;
        octx.imageSmoothingQuality = "high";
        octx.drawImage(photoImg, 0, 0, cw, ch);
        const pd = octx.getImageData(0, 0, cw, ch).data;
        const cells: { x: number; y: number; r: number; g: number; b: number }[] = [];
        for (let y = 0; y < ch; y++) {
          for (let x = 0; x < cw; x++) {
            const i = (y * cw + x) * 4;
            // Positive portrait in both themes: dark features on a light page,
            // light features on a dark page. The bright wall simply fades away.
            cells.push({
              x: px0 + x * step,
              y: py0 + y * step,
              r: light ? boost(pd[i]) : pd[i] * DARK_PHOTO_GAIN,
              g: light ? boost(pd[i + 1]) : pd[i + 1] * DARK_PHOTO_GAIN,
              b: light ? boost(pd[i + 2]) : pd[i + 2] * DARK_PHOTO_GAIN,
            });
          }
        }
        // More portrait dots than title dots: the extras start hidden on top of
        // existing title dots and only separate once the portrait forms.
        const base = particles.length;
        if (cells.length > base) {
          for (let k = base; k < cells.length; k++) {
            particles.push({ ...particles[k % base], ox: 0, oy: 0, delay2: random() * 0.4 });
          }
          particles.sort((a, b) => a.tx - b.tx);
        }
        cells.sort((a, b) => a.x - b.x);
        particles.forEach((pt, i) => {
          const c = cells[Math.floor((i * cells.length) / particles.length)];
          pt.px = c.x;
          pt.py = c.y;
          pt.pr = c.r;
          pt.pg = c.g;
          pt.pb = c.b;
        });
      }
    };

    const draw = () => {
      raf = requestAnimationFrame(draw);
      if (!visible || document.hidden || !particles.length) return;

      const p = clamp(progress.get());
      const r = clamp(reveal.get());
      const q = clamp(photo.get());
      ctx.clearRect(0, 0, width, height);
      if (p <= 0 && r <= 0) return;
      ctx.globalAlpha = p > 0 ? 1 : r;

      const now = performance.now();
      while (shocks.length && now - shocks[0].t0 > SHOCK_LIFE) shocks.shift();
      const pointerIn = !reduceMotion && mouse.x > -9000;

      // Soft glow under the cursor, in the theme's foreground colour.
      if (pointerIn && p > 0.05) {
        const g = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, GRAVITY_R);
        g.addColorStop(0, `rgba(${fg[0]},${fg[1]},${fg[2]},0.10)`);
        g.addColorStop(1, `rgba(${fg[0]},${fg[1]},${fg[2]},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(mouse.x - GRAVITY_R, mouse.y - GRAVITY_R, GRAVITY_R * 2, GRAVITY_R * 2);
      }

      ctx.fillStyle = `rgb(${fg[0]},${fg[1]},${fg[2]})`;
      const span = 1 - 0.4;
      for (const pt of particles) {
        const e = easeInOut(clamp((p - pt.delay) / span));
        let x = pt.fx + (pt.tx - pt.fx) * e;
        let y = pt.fy + (pt.ty - pt.fy) * e;
        let size = dotSize;
        if (q > 0) {
          const e2 = easeInOut(clamp((q - pt.delay2) / span));
          x += (pt.px - x) * e2;
          y += (pt.py - y) * e2;
          size = dotSize + (photoDot - dotSize) * e2;
          const cr = fg[0] + (pt.pr - fg[0]) * e2;
          const cg = fg[1] + (pt.pg - fg[1]) * e2;
          const cb = fg[2] + (pt.pb - fg[2]) * e2;
          ctx.fillStyle = `rgb(${cr | 0},${cg | 0},${cb | 0})`;
        }

        // Cursor gravity: dots near the pointer drift toward it, then spring back.
        if (pointerIn) {
          const dx = mouse.x - x;
          const dy = mouse.y - y;
          const d2 = dx * dx + dy * dy;
          if (d2 < GRAVITY_R * GRAVITY_R && d2 > 4) {
            const d = Math.sqrt(d2);
            const f = (GRAVITY_R - d) / GRAVITY_R;
            pt.ox += (dx / d) * f * f * 2.2;
            pt.oy += (dy / d) * f * f * 2.2;
          }
        }
        // Shockwaves: push dots outward as the ring passes them.
        for (const s of shocks) {
          const age = now - s.t0;
          const ring = age * SHOCK_SPEED;
          const sx = x - s.x;
          const sy = y - s.y;
          const sd = Math.sqrt(sx * sx + sy * sy) || 1;
          const band = Math.abs(sd - ring);
          if (band < 36) {
            const k = (1 - band / 36) * (1 - age / SHOCK_LIFE) * 10;
            pt.ox += (sx / sd) * k;
            pt.oy += (sy / sd) * k;
          }
        }
        pt.ox *= 0.9;
        pt.oy *= 0.9;
        x += pt.ox;
        y += pt.oy;

        ctx.fillRect(Math.round(x), Math.round(y), size, size);
      }
    };

    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
    };
    const onLeave = () => {
      mouse.x = mouse.y = -9999;
    };
    const onDown = (e: PointerEvent) => {
      if (reduceMotion || !visible || clamp(progress.get()) <= 0) return;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) return;
      shocks.push({ x, y, t0: performance.now() });
      if (shocks.length > 4) shocks.shift();
    };

    const im = new Image();
    im.src = photoSrc;
    im.onload = () => {
      photoImg = im;
      build();
    };
    document.fonts.ready.then(build).catch(build);
    // Phones resize the viewport a little whenever the address bar slides in or out
    // while scrolling. Ignore those; rebuild only for a real width or large height change.
    let resizeTimer = 0;
    const ro = new ResizeObserver(() => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        const r = canvas.getBoundingClientRect();
        if (!particles.length || Math.abs(r.width - builtW) > 1 || Math.abs(r.height - builtH) > builtH * 0.2) {
          build();
        }
      }, 150);
    });
    ro.observe(canvas);
    const io = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting), {
      rootMargin: "200px",
    });
    io.observe(canvas);
    // The dots are painted on a canvas, so they cannot ease like CSS colours:
    // fade out, repaint in the new theme, fade back in.
    let lastLight = document.documentElement.classList.contains("light");
    let fadeTimer = 0;
    const mo = new MutationObserver(() => {
      const light = document.documentElement.classList.contains("light");
      if (light === lastLight) return;
      lastLight = light;
      window.clearTimeout(fadeTimer);
      canvas.style.transition = "opacity 0.35s ease";
      canvas.style.opacity = "0";
      fadeTimer = window.setTimeout(() => {
        build();
        canvas.style.opacity = "1";
      }, 360);
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.clearTimeout(fadeTimer);
      window.clearTimeout(resizeTimer);
      mo.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, [progress, reveal, photo, photoSrc, lead, text]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full text-foreground"
    />
  );
}
