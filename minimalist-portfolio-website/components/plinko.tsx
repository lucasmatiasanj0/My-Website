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
    aim: string;
    random: string;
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
    hint: "Balls fall from the centre. Pick a project below, or tap its basket, to aim for it.",
    aim: "Aim for",
    random: "Random",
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
    hint: "As bolas caem do centro. Escolhe um projeto em baixo, ou toca no cesto, para apontares para ele.",
    aim: "Apontar para",
    random: "Aleatório",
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
    hint: "Les billes tombent du centre. Choisis un projet ci-dessous, ou touche son panier, pour viser.",
    aim: "Viser",
    random: "Au hasard",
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

/**
 * Board geometry. A real Plinko triangle: row r has r + 3 pegs, one gap apart, and every
 * row is offset by half a gap. After ROWS rows there are ROWS + 1 slots between the pegs
 * of the last row, and each project basket covers SLOTS_PER_BUCKET of them, so the basket
 * walls sit exactly under pegs of the last row.
 */
const SLOTS_PER_BUCKET = 2;
const ROWS = BUCKETS.length * SLOTS_PER_BUCKET - 1; // 13 rows -> 14 slots -> 7 baskets
const MAX_BOARD = 640;
const MAX_BALLS = 14;
/** Seconds for one hop from peg to peg. */
const HOP = 0.16;

type Ball = {
  /** Horizontal position in gaps from the centre, at each contact: 0 at the first peg. */
  path: number[];
  slot: number;
  t: number;
  hue: number;
  done: boolean;
};

type Geo = {
  w: number;
  h: number;
  gap: number;
  rowH: number;
  cx: number;
  top: number;
  pegR: number;
  ballR: number;
  bucketTop: number;
  bucketH: number;
  vertical: boolean;
};

/** A path of left/right bounces that ends in `slot` (0 .. ROWS). */
function pathTo(slot: number): number[] {
  const moves = Array.from({ length: ROWS }, (_, i) => (i < slot ? 1 : -1));
  for (let i = moves.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [moves[i], moves[j]] = [moves[j], moves[i]];
  }
  const path = [0];
  for (const m of moves) path.push(path[path.length - 1] + m / 2);
  return path;
}

/** Where a ball is `t` seconds after it was dropped. */
function ballAt(ball: Ball, g: Geo): { x: number; y: number; contact: number } {
  const contactY = (row: number) => g.top + row * g.rowH - g.pegR - g.ballR;
  const fall = 0.32; // drop from the top onto the first peg
  const startY = g.ballR + 4;
  if (ball.t < fall) {
    const k = ball.t / fall;
    return { x: g.cx, y: startY + (contactY(0) - startY) * k * k, contact: -1 };
  }
  const tt = ball.t - fall;
  const row = Math.floor(tt / HOP);
  const k = (tt - row * HOP) / HOP;
  if (row < ROWS) {
    // A small arc from one peg to the next: up a little, then down onto the peg.
    const x0 = g.cx + ball.path[row] * g.gap;
    const x1 = g.cx + ball.path[row + 1] * g.gap;
    const y0 = contactY(row);
    const y1 = contactY(row + 1);
    const lift = g.rowH * 0.45;
    const y = y0 + (y1 - y0) * k - lift * 4 * k * (1 - k);
    // Ease sideways so the ball leaves the peg quickly and settles onto the next one.
    const kx = Math.sin((k * Math.PI) / 2);
    return { x: x0 + (x1 - x0) * kx, y, contact: row };
  }
  // Last bounce: off the bottom row and down into the slot.
  const lastX = g.cx + ball.path[ROWS] * g.gap;
  const slotX = g.cx + (ball.slot - ROWS / 2) * g.gap;
  const y0 = contactY(ROWS - 1) + g.rowH;
  const k2 = Math.min(1, (tt - ROWS * HOP) / (HOP * 1.6));
  const y1 = g.bucketTop + g.bucketH * 0.55;
  return { x: lastX + (slotX - lastX) * Math.min(1, k2 * 2), y: y0 + (y1 - y0) * k2 * k2, contact: ROWS };
}

export function Plinko({ locale }: { locale: Locale }) {
  const s = STRINGS[locale] ?? STRINGS.en;
  const reduce = useReducedMotion();
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ballsRef = useRef<Ball[]>([]);
  const geoRef = useRef<Geo | null>(null);
  const flashRef = useRef<Map<string, number>>(new Map());
  const hitsRef = useRef<number[]>(BUCKETS.map(() => 0));
  const [aim, setAim] = useState<number | null>(null);
  const aimRef = useRef<number | null>(null);
  const [result, setResult] = useState<{ id: BucketId; n: number } | null>(null);
  const landCount = useRef(0);

  useEffect(() => {
    aimRef.current = aim;
  }, [aim]);

  const layout = useCallback(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const w = wrap.clientWidth;
    const board = Math.min(w, MAX_BOARD);
    // The last row has ROWS + 2 pegs: leave half a gap of margin on each side.
    const gap = board / (ROWS + 2);
    const rowH = gap * 0.82;
    const vertical = gap * SLOTS_PER_BUCKET < 74;
    const bucketH = vertical ? Math.max(84, gap * 4.2) : 56;
    const top = Math.max(26, gap * 0.9);
    const pegR = Math.max(2, gap * 0.11);
    const ballR = Math.max(3.5, gap * 0.22);
    const bucketTop = top + (ROWS - 1) * rowH + gap * 0.55;
    const h = Math.round(bucketTop + bucketH + 4);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.height = `${h}px`;
    canvas.getContext("2d")?.setTransform(dpr, 0, 0, dpr, 0, 0);
    geoRef.current = { w, h, gap, rowH, cx: w / 2, top, pegR, ballR, bucketTop, bucketH, vertical };
  }, []);

  const land = useCallback((slot: number) => {
    const i = Math.min(BUCKETS.length - 1, Math.floor(slot / SLOTS_PER_BUCKET));
    hitsRef.current[i] = 1;
    landCount.current += 1;
    setResult({ id: BUCKETS[i].id, n: landCount.current });
  }, []);

  /** Drop a ball from the centre. With a target basket it lands there; otherwise any basket, evenly. */
  const drop = useCallback(
    (target?: number | null) => {
      const bucket = target ?? aimRef.current ?? Math.floor(Math.random() * BUCKETS.length);
      const slot = bucket * SLOTS_PER_BUCKET + Math.floor(Math.random() * SLOTS_PER_BUCKET);
      if (reduce) {
        land(slot);
        return;
      }
      const balls = ballsRef.current;
      if (balls.length >= MAX_BALLS) balls.shift();
      balls.push({ path: pathTo(slot), slot, t: 0, hue: 130 + Math.random() * 40, done: false });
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
    let last = performance.now();

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const g = geoRef.current;
      if (!g) return;
      const dark = document.documentElement.classList.contains("dark");
      const css = getComputedStyle(document.documentElement);
      const brandHsl = css.getPropertyValue("--brand").trim() || "142 71% 45%";
      const brand = `hsl(${brandHsl})`;
      const ink = dark ? "rgba(255,255,255,0.8)" : "rgba(0,0,0,0.7)";
      const faint = dark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.05)";
      const wall = dark ? "rgba(255,255,255,0.16)" : "rgba(0,0,0,0.14)";
      const { gap, rowH, cx, top, pegR, ballR, bucketTop, bucketH } = g;

      ctx.clearRect(0, 0, g.w, g.h);

      // Baskets: each spans SLOTS_PER_BUCKET slots, walls lined up under the last row of pegs.
      const left = cx - ((ROWS + 1) / 2) * gap;
      const bw = gap * SLOTS_PER_BUCKET;
      const aimed = aimRef.current;
      BUCKETS.forEach((b, i) => {
        const x = left + i * bw;
        const glow = hitsRef.current[i];
        ctx.fillStyle = glow > 0 ? brand : faint;
        ctx.globalAlpha = glow > 0 ? 0.2 + glow * 0.5 : 1;
        ctx.beginPath();
        ctx.roundRect(x + 2, bucketTop, bw - 4, bucketH, [4, 4, 10, 10]);
        ctx.fill();
        ctx.globalAlpha = 1;
        if (aimed === i) {
          ctx.strokeStyle = brand;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.roundRect(x + 2.75, bucketTop + 0.75, bw - 5.5, bucketH - 1.5, [4, 4, 10, 10]);
          ctx.stroke();
        }
        hitsRef.current[i] = Math.max(0, glow - dt * 0.8);

        ctx.fillStyle = aimed === i || glow > 0.3 ? (dark ? "#fff" : "#000") : ink;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        if (g.vertical) {
          ctx.save();
          ctx.translate(x + bw / 2, bucketTop + bucketH / 2 + 2);
          ctx.rotate(-Math.PI / 2);
          ctx.font = `600 ${Math.max(9, Math.min(11, bw * 0.3))}px var(--font-geist), system-ui, sans-serif`;
          ctx.fillText(b.label, 0, 0, bucketH - 12);
          ctx.restore();
        } else {
          ctx.font = `600 ${bw > 96 ? 12 : 11}px var(--font-geist), system-ui, sans-serif`;
          const words = b.label.split(" ");
          if (words.length > 1 && ctx.measureText(b.label).width > bw - 10) {
            ctx.fillText(words[0], x + bw / 2, bucketTop + bucketH / 2 - 7);
            ctx.fillText(words.slice(1).join(" "), x + bw / 2, bucketTop + bucketH / 2 + 8);
          } else {
            ctx.fillText(b.label, x + bw / 2, bucketTop + bucketH / 2, bw - 8);
          }
        }
      });
      // Basket walls, continuing the peg columns of the last row.
      ctx.strokeStyle = wall;
      ctx.lineWidth = 1;
      for (let i = 0; i <= BUCKETS.length; i++) {
        const x = Math.round(left + i * bw) + 0.5;
        ctx.beginPath();
        ctx.moveTo(x, bucketTop - gap * 0.25);
        ctx.lineTo(x, bucketTop + bucketH * 0.45);
        ctx.stroke();
      }

      // Pegs
      const flash = flashRef.current;
      for (let row = 0; row < ROWS; row++) {
        const n = row + 3;
        for (let c = 0; c < n; c++) {
          const off = c - (n - 1) / 2;
          const key = `${row}:${off}`;
          const f = flash.get(key) ?? 0;
          ctx.fillStyle = f > 0 ? brand : ink;
          ctx.globalAlpha = f > 0 ? 0.6 + f * 0.4 : 0.5;
          ctx.beginPath();
          ctx.arc(cx + off * gap, top + row * rowH, pegR + f * pegR * 0.9, 0, Math.PI * 2);
          ctx.fill();
          if (f > 0) flash.set(key, Math.max(0, f - dt * 3.5));
        }
      }
      ctx.globalAlpha = 1;

      // Balls
      for (const b of ballsRef.current) {
        const prev = ballAt(b, g).contact;
        b.t += dt;
        const pos = ballAt(b, g);
        if (pos.contact !== prev && pos.contact >= 0 && pos.contact < ROWS) {
          flash.set(`${pos.contact}:${b.path[pos.contact]}`, 1);
        }
        if (pos.contact === ROWS && pos.y >= bucketTop + bucketH * 0.55 - 0.5 && !b.done) {
          b.done = true;
          land(b.slot);
        }
        ctx.globalAlpha = b.done ? 0 : 1;
        ctx.fillStyle = `hsl(${b.hue} 75% ${dark ? 62 : 40}%)`;
        ctx.shadowColor = `hsl(${b.hue} 80% 55% / 0.6)`;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, ballR, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
      ctx.globalAlpha = 1;
      ballsRef.current = ballsRef.current.filter((b) => !b.done);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [land]);

  // Tapping a basket aims at it and drops a ball there.
  const onBoard = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const g = geoRef.current;
    if (!g) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const left = g.cx - ((ROWS + 1) / 2) * g.gap;
    const i = Math.floor((x - left) / (g.gap * SLOTS_PER_BUCKET));
    if (y >= g.bucketTop - g.gap && i >= 0 && i < BUCKETS.length) {
      setAim(i);
      aimRef.current = i;
      drop(i);
    } else {
      drop();
    }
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

          <div className="mt-5 flex flex-wrap items-center gap-2" role="radiogroup" aria-label={s.aim}>
            <span className="mr-1 text-xs font-medium text-muted-foreground">{s.aim}</span>
            {[null, ...BUCKETS.map((_, i) => i)].map((i) => {
              const active = aim === i;
              return (
                <button
                  key={i ?? "random"}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setAim(i)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                    active
                      ? "border-brand bg-brand/15 text-foreground"
                      : "border-border text-muted-foreground hover:border-brand/50 hover:text-foreground"
                  }`}
                >
                  {i === null ? s.random : BUCKETS[i].label}
                </button>
              );
            })}
          </div>

          <div className="mt-5 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={() => drop()}
              className="rounded-full bg-foreground px-5 py-2.5 text-sm font-medium text-background transition hover:opacity-90 active:scale-[0.98]"
            >
              {s.drop}
            </button>
            <p className="text-xs text-muted-foreground sm:max-w-[60%] sm:text-right">
              {reduce ? s.reducedMotion : s.hint}
            </p>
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
