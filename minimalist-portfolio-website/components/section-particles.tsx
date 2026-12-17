"use client";

import { useEffect, useRef } from "react";

/**
 * A small, click-through particle badge in the bottom-right corner. As the visitor
 * scrolls, its dots reform into an icon for the section in view. Shapes are sampled
 * from glyphs drawn on an offscreen canvas, so there are no image assets.
 */

const SHAPES: { id: string; glyphs: string[] }[] = [
  { id: "skills", glyphs: ["</>"] },
  { id: "experience", glyphs: ["💼", "▣"] },
  { id: "hackathons", glyphs: ["🏆", "★"] },
  { id: "contact", glyphs: ["✉️", "@"] },
];

const SIZE = 120; // CSS px
const COUNT = 240;

type Dot = { x: number; y: number; vx: number; vy: number; tx: number; ty: number };

function sampleGlyph(glyphs: string[], family: string): [number, number][] {
  for (const glyph of glyphs) {
    const c = document.createElement("canvas");
    c.width = c.height = SIZE;
    const ctx = c.getContext("2d", { willReadFrequently: true })!;
    const fontSize = glyph.length > 2 ? 44 : 78;
    ctx.font = `700 ${fontSize}px ${family}, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#000";
    ctx.fillText(glyph, SIZE / 2, SIZE / 2 + 4);
    const data = ctx.getImageData(0, 0, SIZE, SIZE).data;
    const pts: [number, number][] = [];
    for (let y = 0; y < SIZE; y += 3) {
      for (let x = 0; x < SIZE; x += 3) {
        if (data[(y * SIZE + x) * 4 + 3] > 100) pts.push([x, y]);
      }
    }
    // A glyph the font can't draw comes back empty or as a tiny box: try the next one.
    if (pts.length > 40) return pts;
  }
  return [];
}

export function SectionParticles() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = SIZE * dpr;
    canvas.height = SIZE * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const family = getComputedStyle(document.body).fontFamily;
    const shapes = new Map(SHAPES.map((s) => [s.id, sampleGlyph(s.glyphs, family)]));

    const dots: Dot[] = Array.from({ length: COUNT }, () => {
      const x = Math.random() * SIZE;
      const y = Math.random() * SIZE;
      return { x, y, vx: 0, vy: 0, tx: x, ty: y };
    });

    let active: string | null = null;
    let alpha = 0; // whole badge fades in while a section is active
    let raf = 0;
    let settledFrames = 0;

    const setShape = (id: string | null) => {
      if (id === active) return;
      active = id;
      settledFrames = 0;
      const pts = id ? shapes.get(id) ?? [] : [];
      dots.forEach((d, i) => {
        if (pts.length) {
          const [x, y] = pts[Math.floor((i * pts.length) / COUNT)];
          d.tx = x + (Math.random() - 0.5) * 1.5;
          d.ty = y + (Math.random() - 0.5) * 1.5;
        } else {
          d.tx = Math.random() * SIZE;
          d.ty = Math.random() * SIZE;
        }
        // A little kick so the change reads as dots flying to a new shape.
        d.vx += (Math.random() - 0.5) * 6;
        d.vy += (Math.random() - 0.5) * 6;
      });
      if (!raf) raf = requestAnimationFrame(frame);
    };

    const frame = () => {
      raf = 0;
      if (document.hidden) return;
      const color = getComputedStyle(canvas).color;
      ctx.clearRect(0, 0, SIZE, SIZE);
      alpha += ((active ? 1 : 0) - alpha) * 0.08;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      let moving = 0;
      for (const d of dots) {
        d.vx += (d.tx - d.x) * 0.06;
        d.vy += (d.ty - d.y) * 0.06;
        d.vx *= 0.8;
        d.vy *= 0.8;
        d.x += d.vx;
        d.y += d.vy;
        if (Math.abs(d.vx) + Math.abs(d.vy) > 0.05) moving++;
        ctx.fillRect(d.x, d.y, 1.8, 1.8);
      }
      // Stop the loop once everything has settled; a section change restarts it.
      settledFrames = moving === 0 && Math.abs(alpha - (active ? 1 : 0)) < 0.01 ? settledFrames + 1 : 0;
      if (settledFrames < 10) raf = requestAnimationFrame(frame);
    };

    // The section whose area crosses the middle of the viewport is "in view".
    const visible = new Set<string>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) visible.add(e.target.id);
          else visible.delete(e.target.id);
        }
        const current = SHAPES.find((s) => visible.has(s.id))?.id ?? null;
        setShape(current);
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    for (const s of SHAPES) {
      const el = document.getElementById(s.id);
      if (el) io.observe(el);
    }

    const onVisibility = () => {
      if (!document.hidden && !raf) raf = requestAnimationFrame(frame);
    };
    document.addEventListener("visibilitychange", onVisibility);
    raf = requestAnimationFrame(frame);

    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      style={{ width: SIZE, height: SIZE }}
      className="pointer-events-none fixed bottom-24 right-6 z-40 hidden text-foreground opacity-40 md:block"
    />
  );
}
