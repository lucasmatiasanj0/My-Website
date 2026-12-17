"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Locale } from "@/i18n/config";

/**
 * Skills Plinko: drop a ball, see which project it lands on.
 * Strings live here (en / pt-PT / fr) so the shared translation files stay untouched.
 */

type BucketId = "rtx" | "portfolio" | "swap3" | "checkmate" | "sonae" | "casino" | "pose";

const BUCKETS: { id: BucketId; label: string; href?: string }[] = [
  { id: "casino", label: "Casino games" },
  { id: "swap3", label: "Swap3", href: "https://github.com/A3server/Swap3" },
  { id: "sonae", label: "RAG chatbot" },
  { id: "rtx", label: "RTX-1000", href: "https://github.com/lucasmatiasanj0/RTX_1000" },
  { id: "portfolio", label: "Portfolio", href: "https://github.com/lucasmatiasanj0/My-Website" },
  { id: "checkmate", label: "CheckMate" },
  { id: "pose", label: "Pose AI" },
];

const STRINGS: Record<
  Locale,
  {
    title: string;
    subtitle: string;
    drop: string;
    hint: string;
    landed: string;
    view: string;
    reducedMotion: string;
    desc: Record<BucketId, string>;
  }
> = {
  en: {
    title: "Play a round",
    subtitle:
      "I built Plinko, a crash game and a fortune wheel at Sumcap. This one pays out in projects: drop a ball and see where it lands.",
    drop: "Drop a ball",
    hint: "Or tap anywhere on the board to drop from there.",
    landed: "Landed on",
    view: "View on GitHub",
    reducedMotion: "Reduced motion is on, so balls land instantly.",
    desc: {
      rtx: "A low-latency remix-effects station for DJs, as a standalone app and VST3. C++20 and JUCE.",
      portfolio: "This site: Next.js, three languages, and an AI assistant that answers questions about my work.",
      swap3: "Pay with any token through NEAR in one transaction. Best NEAR project at Activate x Wormhole Miami 2022.",
      checkmate: "A browser extension that fact-checks a page against trusted sources. 2nd place at Shift APPens 2024.",
      sonae: "My master's thesis at Sonae MC: a GPT-4o assistant combining RAG and text-to-SQL over enterprise architecture data.",
      casino: "Plinko, a rocket crash game and a fortune wheel at Sumcap, from the React front end to the odds model.",
      pose: "Real-time pose estimation on camera feeds to help prevent patient falls, built for SafeCaring.",
    },
  },
  pt: {
    title: "Joga uma ronda",
    subtitle:
      "Fiz um Plinko, um crash game e uma roda da sorte na Sumcap. Este paga em projetos: larga uma bola e vê onde cai.",
    drop: "Largar uma bola",
    hint: "Ou toca em qualquer ponto do tabuleiro para a largar daí.",
    landed: "Caiu em",
    view: "Ver no GitHub",
    reducedMotion: "Tens o movimento reduzido ativo, por isso as bolas caem logo.",
    desc: {
      rtx: "Uma estação de efeitos de remix para DJs, com baixa latência, como app e VST3. C++20 e JUCE.",
      portfolio: "Este site: Next.js, três línguas e um assistente de IA que responde a perguntas sobre o meu trabalho.",
      swap3: "Pagar com qualquer token através da NEAR numa só transação. Melhor projeto NEAR no Activate x Wormhole Miami 2022.",
      checkmate: "Uma extensão de browser que verifica os factos de uma página com fontes fidedignas. 2.º lugar no Shift APPens 2024.",
      sonae: "A minha tese de mestrado na Sonae MC: um assistente GPT-4o que junta RAG e text-to-SQL sobre dados de arquitetura empresarial.",
      casino: "Plinko, um crash game com um foguetão e uma roda da sorte na Sumcap, do front end em React ao modelo de probabilidades.",
      pose: "Estimativa de pose em tempo real a partir de câmaras, para ajudar a prevenir quedas de doentes, feita para a SafeCaring.",
    },
  },
  fr: {
    title: "Joue une partie",
    subtitle:
      "J'ai créé un Plinko, un crash game et une roue de la fortune chez Sumcap. Celui-ci paie en projets : lâche une bille et regarde où elle tombe.",
    drop: "Lâcher une bille",
    hint: "Ou touche le plateau pour la lâcher à cet endroit.",
    landed: "Tombée sur",
    view: "Voir sur GitHub",
    reducedMotion: "Le mouvement réduit est activé, les billes tombent directement.",
    desc: {
      rtx: "Une station d'effets de remix pour DJ à faible latence, en application et en VST3. C++20 et JUCE.",
      portfolio: "Ce site : Next.js, trois langues et un assistant IA qui répond aux questions sur mon travail.",
      swap3: "Payer avec n'importe quel token via NEAR en une seule transaction. Meilleur projet NEAR à Activate x Wormhole Miami 2022.",
      checkmate: "Une extension de navigateur qui vérifie les faits d'une page avec des sources fiables. 2e place à Shift APPens 2024.",
      sonae: "Mon mémoire de master chez Sonae MC : un assistant GPT-4o combinant RAG et text-to-SQL sur des données d'architecture d'entreprise.",
      casino: "Plinko, un crash game avec une fusée et une roue de la fortune chez Sumcap, du front React au modèle de probabilités.",
      pose: "Estimation de pose en temps réel sur des flux caméra pour aider à prévenir les chutes de patients, pour SafeCaring.",
    },
  },
};

const ROWS = 9;
const GRAVITY = 0.16;
const BOUNCE = 0.55;
const MAX_BALLS = 12;

type Ball = { x: number; y: number; vx: number; vy: number; r: number; done: boolean; hue: number };
type Peg = { x: number; y: number; r: number; flash: number };

export function Plinko({ locale }: { locale: Locale }) {
  const s = STRINGS[locale] ?? STRINGS.en;
  const reduce = useReducedMotion();
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ballsRef = useRef<Ball[]>([]);
  const pegsRef = useRef<Peg[]>([]);
  const sizeRef = useRef({ w: 0, h: 0 });
  const hitsRef = useRef<number[]>(BUCKETS.map(() => 0));
  const [result, setResult] = useState<{ id: BucketId; n: number } | null>(null);
  const landCount = useRef(0);

  const layout = useCallback(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const w = wrap.clientWidth;
    const h = Math.round(Math.min(Math.max(w * 0.8, 340), 520));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.height = `${h}px`;
    canvas.getContext("2d")?.setTransform(dpr, 0, 0, dpr, 0, 0);
    sizeRef.current = { w, h };

    // Triangle of pegs, widening towards the buckets.
    const pegs: Peg[] = [];
    const top = 46;
    const bucketH = 54;
    const gapY = (h - top - bucketH - 26) / (ROWS - 1);
    const gapX = w / (BUCKETS.length + 2);
    const pegR = Math.max(3, Math.min(5, w / 140));
    for (let row = 0; row < ROWS; row++) {
      // Widens by one peg per row up to buckets + 2, then alternates so rows stay staggered.
      const maxCols = BUCKETS.length + 2;
      const cols = row + 3 <= maxCols ? row + 3 : maxCols - ((row + 3 - maxCols) % 2);
      const rowW = (cols - 1) * gapX;
      for (let c = 0; c < cols; c++) {
        const x = w / 2 - rowW / 2 + c * gapX;
        if (x < 8 || x > w - 8) continue;
        pegs.push({ x, y: top + row * gapY, r: pegR, flash: 0 });
      }
    }
    pegsRef.current = pegs;
  }, []);

  const land = useCallback((x: number) => {
    const { w } = sizeRef.current;
    const i = Math.min(BUCKETS.length - 1, Math.max(0, Math.floor((x / w) * BUCKETS.length)));
    hitsRef.current[i] = 1;
    landCount.current += 1;
    setResult({ id: BUCKETS[i].id, n: landCount.current });
  }, []);

  const drop = useCallback(
    (atX?: number) => {
      const { w } = sizeRef.current;
      if (!w) return;
      const x = atX ?? w / 2 + (Math.random() - 0.5) * w * 0.12;
      if (reduce) {
        // No animation: pick the bucket with a quick simulated walk.
        let pos = x;
        for (let row = 0; row < ROWS; row++) pos += (Math.random() < 0.5 ? -1 : 1) * (w / (BUCKETS.length + 2)) * 0.5;
        land(Math.min(w - 1, Math.max(0, pos)));
        return;
      }
      const balls = ballsRef.current.filter((b) => !b.done);
      if (balls.length >= MAX_BALLS) balls.shift();
      balls.push({
        x: Math.min(w - 12, Math.max(12, x)),
        y: 14,
        vx: (Math.random() - 0.5) * 0.6,
        vy: 0,
        r: Math.max(5, Math.min(8, w / 85)),
        done: false,
        hue: 130 + Math.random() * 40,
      });
      ballsRef.current = balls;
    },
    [land, reduce],
  );

  useEffect(() => {
    layout();
    const ro = new ResizeObserver(() => layout());
    if (wrapRef.current) ro.observe(wrapRef.current);
    return () => ro.disconnect();
  }, [layout]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    let raf = 0;

    const frame = () => {
      const { w, h } = sizeRef.current;
      const dark = document.documentElement.classList.contains("dark");
      const css = getComputedStyle(document.documentElement);
      const brand = `hsl(${css.getPropertyValue("--brand").trim() || "142 71% 45%"})`;
      const ink = dark ? "rgba(255,255,255,0.75)" : "rgba(0,0,0,0.65)";
      const faint = dark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)";
      const bucketH = 54;
      const bucketTop = h - bucketH;
      const bw = w / BUCKETS.length;

      ctx.clearRect(0, 0, w, h);

      // Buckets
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `500 ${w < 480 ? 9 : 11}px var(--font-geist), system-ui, sans-serif`;
      BUCKETS.forEach((b, i) => {
        const glow = hitsRef.current[i];
        ctx.fillStyle = glow > 0 ? brand : faint;
        ctx.globalAlpha = glow > 0 ? 0.25 + glow * 0.55 : 1;
        ctx.beginPath();
        ctx.roundRect(i * bw + 3, bucketTop, bw - 6, bucketH - 4, 10);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = ink;
        const words = b.label.split(" ");
        if (words.length > 1 && w < 640) {
          ctx.fillText(words[0], i * bw + bw / 2, bucketTop + bucketH / 2 - 8);
          ctx.fillText(words.slice(1).join(" "), i * bw + bw / 2, bucketTop + bucketH / 2 + 6);
        } else {
          ctx.fillText(b.label, i * bw + bw / 2, bucketTop + bucketH / 2 - 2);
        }
        hitsRef.current[i] = Math.max(0, glow - 0.012);
      });

      // Pegs
      for (const p of pegsRef.current) {
        ctx.fillStyle = p.flash > 0 ? brand : ink;
        ctx.globalAlpha = p.flash > 0 ? 1 : 0.45;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r + p.flash * 2, 0, Math.PI * 2);
        ctx.fill();
        p.flash = Math.max(0, p.flash - 0.06);
      }
      ctx.globalAlpha = 1;

      // Balls
      for (const b of ballsRef.current) {
        if (b.done) continue;
        b.vy += GRAVITY;
        b.x += b.vx;
        b.y += b.vy;
        for (const p of pegsRef.current) {
          const dx = b.x - p.x;
          const dy = b.y - p.y;
          const min = b.r + p.r;
          const d2 = dx * dx + dy * dy;
          if (d2 < min * min && d2 > 0) {
            const d = Math.sqrt(d2);
            const nx = dx / d;
            const ny = dy / d;
            b.x = p.x + nx * min;
            b.y = p.y + ny * min;
            const dot = b.vx * nx + b.vy * ny;
            b.vx = (b.vx - 2 * dot * nx) * BOUNCE + (Math.random() - 0.5) * 0.5;
            b.vy = (b.vy - 2 * dot * ny) * BOUNCE;
            p.flash = 1;
          }
        }
        if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * BOUNCE; }
        if (b.x > w - b.r) { b.x = w - b.r; b.vx = -Math.abs(b.vx) * BOUNCE; }
        if (b.y > bucketTop + 10) {
          b.done = true;
          land(b.x);
          continue;
        }
        ctx.fillStyle = `hsl(${b.hue} 75% ${dark ? 60 : 42}%)`;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ballsRef.current = ballsRef.current.filter((b) => !b.done);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [land]);

  const onBoard = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    drop(e.clientX - rect.left);
  };

  const bucket = result ? BUCKETS.find((b) => b.id === result.id)! : null;

  return (
    <section id="play" className="px-6 py-32">
      <div className="mx-auto max-w-4xl">
        <h2 className="mb-4 text-balance text-2xl font-semibold tracking-tight text-foreground sm:text-4xl">
          {s.title}
        </h2>
        <p className="mb-10 max-w-2xl text-pretty text-muted-foreground">{s.subtitle}</p>

        <div className="rounded-2xl border border-border bg-card p-4 sm:p-6">
          <div ref={wrapRef} className="w-full">
            <canvas
              ref={canvasRef}
              onPointerDown={onBoard}
              aria-label={s.drop}
              role="img"
              className="block w-full cursor-pointer touch-manipulation select-none"
            />
          </div>
          <div className="mt-5 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={() => drop()}
              className="rounded-full bg-foreground px-5 py-2.5 text-sm font-medium text-background transition hover:opacity-90 active:scale-[0.98]"
            >
              {s.drop}
            </button>
            <p className="text-xs text-muted-foreground">{reduce ? s.reducedMotion : s.hint}</p>
          </div>
        </div>

        <div aria-live="polite" className="mt-4 min-h-[7rem]">
          <AnimatePresence mode="wait">
            {bucket && result && (
              <motion.div
                key={result.n}
                initial={reduce ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="rounded-2xl border border-brand/40 bg-gradient-to-br from-brand/15 via-card to-card p-5"
              >
                <p className="text-xs font-medium uppercase tracking-wider text-brand">{s.landed}</p>
                <p className="mt-1 text-lg font-semibold text-foreground">{bucket.label}</p>
                <p className="mt-1 text-sm text-muted-foreground">{s.desc[bucket.id]}</p>
                {bucket.href && (
                  <a
                    href={bucket.href}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-flex text-sm font-medium text-foreground underline decoration-brand/60 underline-offset-4 hover:decoration-brand"
                  >
                    {s.view} →
                  </a>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
