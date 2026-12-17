"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Locale } from "@/i18n/config";
import type { Band, RemixEngine, RollRate } from "@/lib/remix-audio";

const EASE = [0.16, 1, 0.3, 1] as const;

const STRINGS: Record<
  Locale,
  {
    title: string;
    subtitle: string;
    play: string;
    stop: string;
    scene: string;
    breakDown: string;
    buildUp: string;
    sceneHint: string;
    isolate: string;
    isolateHint: string;
    bands: Record<Band, string>;
    killed: string;
    roll: string;
    rollHint: string;
    reset: string;
    full: string;
    link: string;
    soundOn: string;
  }
> = {
  en: {
    title: "Remix station",
    subtitle: "A pocket version of RTX-1000, the DJ effects app I built. Hit play and mess with the groove.",
    play: "Play",
    stop: "Stop",
    scene: "Scene FX",
    breakDown: "Break Down",
    buildUp: "Build Up",
    sceneHint: "Left filters it down, right builds the tension.",
    isolate: "Isolate",
    isolateHint: "Kill a frequency band.",
    bands: { low: "Low", mid: "Mid", high: "Hi" },
    killed: "killed",
    roll: "X-Pad roll",
    rollHint: "Hold to roll the drums.",
    reset: "Centre",
    full: "The full version is a native C++/JUCE app with true bypass and a beat-locked clock.",
    link: "See RTX-1000 on GitHub",
    soundOn: "Sound on 🔊",
  },
  pt: {
    title: "Estação de remix",
    subtitle: "Uma versão de bolso do RTX-1000, a app de efeitos para DJ que criei. Carrega no play e brinca com o groove.",
    play: "Tocar",
    stop: "Parar",
    scene: "Scene FX",
    breakDown: "Break Down",
    buildUp: "Build Up",
    sceneHint: "À esquerda abafa o som, à direita cria tensão.",
    isolate: "Isolate",
    isolateHint: "Corta uma banda de frequências.",
    bands: { low: "Graves", mid: "Médios", high: "Agudos" },
    killed: "cortado",
    roll: "X-Pad roll",
    rollHint: "Mantém carregado para repetir a bateria.",
    reset: "Centrar",
    full: "A versão completa é uma app nativa em C++/JUCE, com true bypass e relógio sincronizado com o tempo.",
    link: "Ver o RTX-1000 no GitHub",
    soundOn: "Liga o som 🔊",
  },
  fr: {
    title: "Station de remix",
    subtitle: "Une version de poche de RTX-1000, l'app d'effets DJ que j'ai créée. Lance la lecture et joue avec le groove.",
    play: "Lecture",
    stop: "Stop",
    scene: "Scene FX",
    breakDown: "Break Down",
    buildUp: "Build Up",
    sceneHint: "À gauche le son se ferme, à droite la tension monte.",
    isolate: "Isolate",
    isolateHint: "Coupe une bande de fréquences.",
    bands: { low: "Basses", mid: "Médiums", high: "Aigus" },
    killed: "coupé",
    roll: "X-Pad roll",
    rollHint: "Maintiens pour faire rouler la batterie.",
    reset: "Centrer",
    full: "La version complète est une app native C++/JUCE, avec true bypass et horloge calée sur le tempo.",
    link: "Voir RTX-1000 sur GitHub",
    soundOn: "Active le son 🔊",
  },
};

const ROLLS: { rate: RollRate; label: string }[] = [
  { rate: 2, label: "1/2" },
  { rate: 4, label: "1/4" },
  { rate: 8, label: "1/8" },
];

export function RemixStation({ locale }: { locale: Locale }) {
  const s = STRINGS[locale] ?? STRINGS.en;
  const reduce = useReducedMotion();
  const engineRef = useRef<RemixEngine | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stepRef = useRef(-1);
  const [playing, setPlaying] = useState(false);
  const [scene, setScene] = useState(0); // -100..100
  const [killed, setKilled] = useState<Record<Band, boolean>>({ low: false, mid: false, high: false });
  const [roll, setRoll] = useState<RollRate | null>(null);

  const getEngine = useCallback(async () => {
    if (!engineRef.current) {
      const { RemixEngine } = await import("@/lib/remix-audio");
      const engine = new RemixEngine();
      engine.onStep = (step) => {
        stepRef.current = step;
      };
      engineRef.current = engine;
    }
    return engineRef.current;
  }, []);

  // Clean up audio on unmount.
  useEffect(() => {
    return () => {
      void engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, []);

  // Push UI state into the engine.
  useEffect(() => {
    engineRef.current?.setScene(scene / 100);
  }, [scene]);
  useEffect(() => {
    const e = engineRef.current;
    if (!e) return;
    (Object.keys(killed) as Band[]).forEach((b) => e.setBandKilled(b, killed[b]));
  }, [killed]);
  useEffect(() => {
    engineRef.current?.setRoll(roll);
  }, [roll]);

  const togglePlay = async () => {
    const e = await getEngine();
    if (e.playing) {
      e.stop();
      setPlaying(false);
      stepRef.current = -1;
    } else {
      e.setScene(scene / 100);
      (Object.keys(killed) as Band[]).forEach((b) => e.setBandKilled(b, killed[b]));
      e.setRoll(roll);
      await e.start();
      setPlaying(true);
    }
  };

  // Stop when the tab is hidden, so it doesn't keep playing in the background.
  useEffect(() => {
    const onHide = () => {
      if (document.hidden && engineRef.current?.playing) {
        engineRef.current.stop();
        setPlaying(false);
      }
    };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, []);

  // Visualizer: spectrum bars + 16 step lights.
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    let raf = 0;
    let bins: Uint8Array<ArrayBuffer> | null = null;
    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const styles = getComputedStyle(canvas);
      const brand = `hsl(${styles.getPropertyValue("--brand").trim() || "142 71% 45%"})`;
      const muted = `hsl(${styles.getPropertyValue("--muted-foreground").trim() || "0 0% 50%"} / 0.25)`;

      const e = engineRef.current;
      const barH = h - 22;
      if (e) {
        if (!bins || bins.length !== e.analyser.frequencyBinCount) bins = new Uint8Array(e.analyser.frequencyBinCount);
        e.analyser.getByteFrequencyData(bins);
      }
      const n = 32;
      const gap = 3;
      const bw = (w - gap * (n - 1)) / n;
      for (let i = 0; i < n; i++) {
        const v = bins ? bins[Math.min(bins.length - 1, Math.floor((i / n) ** 1.6 * bins.length))] / 255 : 0;
        const bh = Math.max(2, v * barH);
        ctx.fillStyle = v > 0.02 ? brand : muted;
        ctx.globalAlpha = 0.35 + v * 0.65;
        ctx.fillRect(i * (bw + gap), barH - bh, bw, bh);
      }
      ctx.globalAlpha = 1;

      const step = stepRef.current;
      const sw = (w - 3 * 15) / 16;
      for (let i = 0; i < 16; i++) {
        ctx.fillStyle = i === step ? brand : muted;
        ctx.globalAlpha = i === step ? 1 : i % 4 === 0 ? 0.9 : 0.6;
        ctx.fillRect(i * (sw + 3), h - 10, sw, 8);
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  const rise = (delay: number) => ({
    initial: reduce ? false : { opacity: 0, y: 24 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.2 },
    transition: { duration: 0.7, delay, ease: EASE },
  });

  const sceneLabel = scene < -5 ? s.breakDown : scene > 5 ? s.buildUp : "—";
  const endRoll = () => setRoll(null);

  return (
    <section id="remix" className="px-6 py-32">
      <div className="mx-auto max-w-4xl">
        <h2 className="mb-4 text-balance text-2xl font-semibold tracking-tight text-foreground sm:text-4xl">{s.title}</h2>
        <p className="mb-12 max-w-2xl text-muted-foreground">{s.subtitle}</p>

        <motion.div
          {...rise(0)}
          className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-brand/20 via-card to-card p-6 dark:from-brand/10 md:p-9"
        >
          {/* Transport + visualizer */}
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={togglePlay}
              aria-pressed={playing}
              className={`flex h-20 w-20 shrink-0 items-center justify-center rounded-full border text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                playing
                  ? "border-brand bg-brand text-background shadow-[0_0_40px_-8px_hsl(var(--brand))]"
                  : "border-border bg-background/60 text-foreground hover:border-brand/60"
              }`}
            >
              {playing ? `■ ${s.stop}` : `▶ ${s.play}`}
            </button>
            <div className="min-w-0 flex-1">
              <canvas ref={canvasRef} aria-hidden className="h-24 w-full" />
              <p className="mt-2 text-xs text-muted-foreground">124 BPM · {s.soundOn}</p>
            </div>
          </div>

          {/* Scene FX */}
          <div className="mt-10">
            <div className="mb-3 flex items-baseline justify-between gap-4">
              <label htmlFor="remix-scene" className="text-sm font-semibold text-foreground">
                {s.scene}
              </label>
              <span className="text-xs font-medium text-brand" aria-live="polite">
                {sceneLabel}
              </span>
            </div>
            <input
              id="remix-scene"
              type="range"
              min={-100}
              max={100}
              step={1}
              value={scene}
              onChange={(e) => setScene(Number(e.target.value))}
              onDoubleClick={() => setScene(0)}
              aria-valuetext={`${sceneLabel} ${Math.abs(scene)}%`}
              className="h-2 w-full cursor-pointer accent-[hsl(var(--brand))]"
            />
            <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
              <span>← {s.breakDown}</span>
              <button
                type="button"
                onClick={() => setScene(0)}
                className="rounded-full border border-border px-2.5 py-0.5 transition hover:border-brand/60 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                {s.reset}
              </button>
              <span>{s.buildUp} →</span>
            </div>
            <p className="mt-2 text-xs text-muted-foreground/80">{s.sceneHint}</p>
          </div>

          <div className="mt-10 grid gap-8 sm:grid-cols-2">
            {/* Isolate */}
            <div>
              <p className="text-sm font-semibold text-foreground">{s.isolate}</p>
              <p className="mb-3 text-xs text-muted-foreground/80">{s.isolateHint}</p>
              <div className="flex gap-2">
                {(["low", "mid", "high"] as Band[]).map((b) => (
                  <button
                    key={b}
                    type="button"
                    aria-pressed={killed[b]}
                    aria-label={`${s.isolate} ${s.bands[b]}${killed[b] ? ` (${s.killed})` : ""}`}
                    onClick={() => setKilled((k) => ({ ...k, [b]: !k[b] }))}
                    className={`flex-1 rounded-xl border px-3 py-3 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                      killed[b]
                        ? "border-red-500/60 bg-red-500/10 text-red-500 line-through"
                        : "border-border bg-background/60 text-foreground hover:border-brand/60"
                    }`}
                  >
                    {s.bands[b]}
                  </button>
                ))}
              </div>
            </div>

            {/* X-Pad roll */}
            <div>
              <p className="text-sm font-semibold text-foreground">{s.roll}</p>
              <p className="mb-3 text-xs text-muted-foreground/80">{s.rollHint}</p>
              <div className="flex gap-2">
                {ROLLS.map(({ rate, label }) => (
                  <button
                    key={rate}
                    type="button"
                    aria-pressed={roll === rate}
                    onPointerDown={(e) => {
                      e.currentTarget.setPointerCapture?.(e.pointerId);
                      setRoll(rate);
                    }}
                    onPointerUp={endRoll}
                    onPointerCancel={endRoll}
                    onKeyDown={(e) => {
                      if ((e.key === " " || e.key === "Enter") && !e.repeat) {
                        e.preventDefault();
                        setRoll(rate);
                      }
                    }}
                    onKeyUp={(e) => {
                      if (e.key === " " || e.key === "Enter") endRoll();
                    }}
                    onBlur={endRoll}
                    className={`flex-1 select-none touch-none rounded-xl border px-3 py-3 font-mono text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                      roll === rate
                        ? "border-brand bg-brand/20 text-foreground"
                        : "border-border bg-background/60 text-foreground hover:border-brand/60"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-10 flex flex-col gap-3 border-t border-border pt-6 text-sm sm:flex-row sm:items-center sm:justify-between">
            <p className="text-muted-foreground">{s.full}</p>
            <a
              href="https://github.com/lucasmatiasanj0/RTX_1000"
              target="_blank"
              rel="noreferrer"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-brand/60 px-4 py-1.5 font-medium text-foreground transition hover:bg-brand/10 dark:border-brand/40"
            >
              {s.link} ↗
            </a>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
