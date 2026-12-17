"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Locale } from "@/i18n/config";

/**
 * Hidden easter eggs. Found eggs are remembered in localStorage, and a small counter
 * appears after the first find. Self-contained: strings live here so the main
 * translation files stay untouched.
 */

type EggId = "konami" | "matcha" | "hire" | "disco" | "console" | "trophy";

const EGGS: EggId[] = ["konami", "matcha", "hire", "disco", "console", "trophy"];

const STRINGS: Record<
  Locale,
  {
    found: string;
    counter: (n: number, total: number) => string;
    allFound: string;
    reset: string;
    close: string;
    eggs: Record<EggId, { name: string; hint: string; message: string }>;
  }
> = {
  en: {
    found: "Easter egg found!",
    counter: (n, total) => `${n}/${total} easter eggs`,
    allFound: "You found them all. You clearly pay attention to detail. Let's talk!",
    reset: "Reset",
    close: "Close",
    eggs: {
      konami: { name: "Old-school gamer", hint: "↑ ↑ ↓ ↓ …", message: "↑↑↓↓←→←→BA. Respect." },
      matcha: { name: "Matcha break", hint: "Type my favourite drink", message: "Matcha time 🍵" },
      hire: { name: "Root access", hint: "Type a magic word with sudo powers", message: "sudo hire lucas → permission granted ✅" },
      disco: { name: "Disco mode", hint: "Can't decide between light and dark?", message: "Light, dark, light, dark… disco! 🪩" },
      console: { name: "Curious developer", hint: "Developers look under the hood", message: "You found the console secret. Fellow dev spotted 👀" },
      trophy: { name: "Trophy hunter", hint: "Big numbers like to be clicked", message: "Shiny trophy 🏆 Miami 2022 was a good week." },
    },
  },
  pt: {
    found: "Easter egg encontrado!",
    counter: (n, total) => `${n}/${total} easter eggs`,
    allFound: "Encontraste todos. Tens mesmo atenção ao detalhe. Vamos falar!",
    reset: "Recomeçar",
    close: "Fechar",
    eggs: {
      konami: { name: "Gamer à antiga", hint: "↑ ↑ ↓ ↓ …", message: "↑↑↓↓←→←→BA. Respeito." },
      matcha: { name: "Pausa para matcha", hint: "Escreve a minha bebida preferida", message: "Hora do matcha 🍵" },
      hire: { name: "Acesso root", hint: "Escreve uma palavra mágica com poderes de sudo", message: "sudo hire lucas → permissão concedida ✅" },
      disco: { name: "Modo disco", hint: "Não te decides entre claro e escuro?", message: "Claro, escuro, claro, escuro… disco! 🪩" },
      console: { name: "Programador curioso", hint: "Os programadores espreitam por baixo do capô", message: "Encontraste o segredo da consola. Outro dev por aqui 👀" },
      trophy: { name: "Caçador de troféus", hint: "Os números grandes gostam de cliques", message: "Troféu brilhante 🏆 Miami 2022 foi uma boa semana." },
    },
  },
  fr: {
    found: "Easter egg trouvé !",
    counter: (n, total) => `${n}/${total} easter eggs`,
    allFound: "Tu les as tous trouvés. Le sens du détail, ça se voit. Parlons-en !",
    reset: "Recommencer",
    close: "Fermer",
    eggs: {
      konami: { name: "Gamer à l'ancienne", hint: "↑ ↑ ↓ ↓ …", message: "↑↑↓↓←→←→BA. Respect." },
      matcha: { name: "Pause matcha", hint: "Tape ma boisson préférée", message: "L'heure du matcha 🍵" },
      hire: { name: "Accès root", hint: "Tape un mot magique avec les pouvoirs de sudo", message: "sudo hire lucas → permission accordée ✅" },
      disco: { name: "Mode disco", hint: "Tu hésites entre clair et sombre ?", message: "Clair, sombre, clair, sombre… disco ! 🪩" },
      console: { name: "Dev curieux", hint: "Les devs regardent sous le capot", message: "Tu as trouvé le secret de la console. Un dev parmi nous 👀" },
      trophy: { name: "Chasseur de trophées", hint: "Les grands chiffres aiment les clics", message: "Trophée brillant 🏆 Miami 2022, quelle semaine." },
    },
  },
};

const STORAGE_KEY = "easter-eggs-found";
const KONAMI = ["arrowup", "arrowup", "arrowdown", "arrowdown", "arrowleft", "arrowright", "arrowleft", "arrowright", "b", "a"];

function loadFound(): EggId[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as string[]) : [];
    return parsed.filter((id): id is EggId => (EGGS as string[]).includes(id));
  } catch {
    return [];
  }
}

function saveFound(found: EggId[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(found));
  } catch {
    /* storage can be unavailable (private mode); the eggs still work for this visit */
  }
}

const isTyping = (el: EventTarget | null) =>
  el instanceof HTMLElement && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName));

export function EasterEggs({ locale }: { locale: Locale }) {
  const s = STRINGS[locale] ?? STRINGS.en;
  const reduce = useReducedMotion();
  const [found, setFound] = useState<EggId[]>([]);
  const [toast, setToast] = useState<EggId | null>(null);
  const [open, setOpen] = useState(false);
  const [effect, setEffect] = useState<{ kind: "confetti" | "matcha" | "disco"; key: number } | null>(null);
  const foundRef = useRef<EggId[]>([]);

  useEffect(() => {
    const initial = loadFound();
    foundRef.current = initial;
    setFound(initial);
  }, []);

  const discover = useCallback(
    (id: EggId, fx: "confetti" | "matcha" | "disco" = "confetti") => {
      if (!reduce) setEffect({ kind: fx, key: Date.now() });
      setToast(id);
      if (foundRef.current.includes(id)) return;
      const next = [...foundRef.current, id];
      foundRef.current = next;
      setFound(next);
      saveFound(next);
    },
    [reduce],
  );

  // Keyboard eggs: Konami code, and typing "matcha" or "hire" anywhere outside a form field.
  useEffect(() => {
    let konamiIdx = 0;
    let typed = "";
    const onKey = (e: KeyboardEvent) => {
      if (isTyping(e.target)) return;
      const key = e.key.toLowerCase();
      konamiIdx = key === KONAMI[konamiIdx] ? konamiIdx + 1 : key === KONAMI[0] ? 1 : 0;
      if (konamiIdx === KONAMI.length) {
        konamiIdx = 0;
        discover("konami");
      }
      if (key.length === 1) {
        typed = (typed + key).slice(-12);
        if (typed.endsWith("matcha")) discover("matcha", "matcha");
        if (typed.endsWith("hire") || typed.endsWith("sudo")) discover("hire");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [discover]);

  // Disco: switching the theme 4 times within 3 seconds.
  useEffect(() => {
    const root = document.documentElement;
    let last = root.classList.contains("dark");
    let switches: number[] = [];
    const obs = new MutationObserver(() => {
      const now = root.classList.contains("dark");
      if (now === last) return;
      last = now;
      const t = Date.now();
      switches = [...switches.filter((x) => t - x < 3000), t];
      if (switches.length >= 4) {
        switches = [];
        discover("disco", "disco");
      }
    });
    obs.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => obs.disconnect();
  }, [discover]);

  // Console: a message for developers who open DevTools, with a function to call.
  useEffect(() => {
    const w = window as unknown as { lucas?: Record<string, unknown> };
    w.lucas = {
      hello: () => {
        discover("console");
        return "👋 Thanks for looking under the hood. lucasmatiasanjo@gmail.com";
      },
    };
    console.log(
      "%c Hey, developer 👋 %c\nType lucas.hello() to find an easter egg.",
      "background:#16a34a;color:#fff;padding:4px 8px;border-radius:6px;font-weight:600",
      "color:inherit",
    );
    return () => {
      delete w.lucas;
    };
  }, [discover]);

  // Trophy: clicking any element marked data-egg="trophy" three times quickly.
  useEffect(() => {
    let clicks: number[] = [];
    const onClick = (e: MouseEvent) => {
      const el = (e.target as HTMLElement | null)?.closest?.('[data-egg="trophy"]');
      if (!el) return;
      const t = Date.now();
      clicks = [...clicks.filter((x) => t - x < 1500), t];
      if (clicks.length >= 3) {
        clicks = [];
        discover("trophy");
      }
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [discover]);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(id);
  }, [toast]);

  const allFound = found.length === EGGS.length;

  return (
    <>
      {effect && <Effect key={effect.key} kind={effect.kind} onDone={() => setEffect(null)} />}

      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[80] flex justify-center px-4">
      <AnimatePresence>
        {toast && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10 }}
            className="pointer-events-auto w-full max-w-[380px] rounded-2xl border border-brand/40 bg-card/95 px-5 py-4 shadow-2xl backdrop-blur"
          >
            <p className="text-xs font-medium uppercase tracking-wider text-brand">{s.found}</p>
            <p className="mt-1 text-sm font-semibold text-foreground">{s.eggs[toast].name}</p>
            <p className="mt-0.5 text-sm text-muted-foreground">{s.eggs[toast].message}</p>
            <p className="mt-2 text-xs text-muted-foreground">{s.counter(found.length, EGGS.length)}</p>
          </motion.div>
        )}
      </AnimatePresence>
      </div>

      {found.length > 0 && (
        <div className="fixed bottom-5 left-5 z-[75]">
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            className="rounded-full border border-border bg-card/90 px-3.5 py-2 text-xs font-medium text-foreground shadow-lg backdrop-blur transition hover:border-brand/60"
          >
            🥚 {s.counter(found.length, EGGS.length)}
          </button>
          <AnimatePresence>
            {open && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                className="absolute bottom-12 left-0 w-72 rounded-2xl border border-border bg-card/95 p-4 shadow-2xl backdrop-blur"
              >
                <ul className="space-y-2.5">
                  {EGGS.map((id) => {
                    const got = found.includes(id);
                    return (
                      <li key={id} className="flex gap-2.5 text-sm">
                        <span aria-hidden>{got ? "✅" : "🔒"}</span>
                        <span>
                          <span className={got ? "font-medium text-foreground" : "text-muted-foreground"}>
                            {got ? s.eggs[id].name : "???"}
                          </span>
                          {!got && <span className="block text-xs text-muted-foreground/80">{s.eggs[id].hint}</span>}
                        </span>
                      </li>
                    );
                  })}
                </ul>
                {allFound && <p className="mt-3 text-sm text-brand">{s.allFound}</p>}
                <div className="mt-3 flex justify-between text-xs">
                  <button
                    type="button"
                    className="text-muted-foreground hover:text-foreground"
                    onClick={() => {
                      foundRef.current = [];
                      setFound([]);
                      saveFound([]);
                      setOpen(false);
                    }}
                  >
                    {s.reset}
                  </button>
                  <button type="button" className="text-muted-foreground hover:text-foreground" onClick={() => setOpen(false)}>
                    {s.close}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </>
  );
}

/** Full-screen, click-through canvas effect that cleans itself up. */
function Effect({ kind, onDone }: { kind: "confetti" | "matcha" | "disco"; onDone: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.scale(dpr, dpr);

    const colors = ["#22c55e", "#86efac", "#facc15", "#f472b6", "#60a5fa", "#ffffff"];
    const duration = kind === "disco" ? 2600 : 2400;
    type P = { x: number; y: number; vx: number; vy: number; r: number; rot: number; vr: number; c: string };
    const parts: P[] = Array.from({ length: kind === "matcha" ? 40 : 140 }, () =>
      kind === "matcha"
        ? { x: Math.random() * w, y: -40 - Math.random() * h * 0.6, vx: (Math.random() - 0.5) * 0.6, vy: 2 + Math.random() * 2.5, r: 18 + Math.random() * 12, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.05, c: "" }
        : { x: w / 2, y: h * 0.55, vx: (Math.random() - 0.5) * 16, vy: -6 - Math.random() * 12, r: 3 + Math.random() * 4, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, c: colors[(Math.random() * colors.length) | 0] },
    );

    const start = performance.now();
    let raf = 0;
    const frame = (now: number) => {
      const t = now - start;
      ctx.clearRect(0, 0, w, h);
      if (kind === "disco") {
        const hue = (t / 6) % 360;
        ctx.fillStyle = `hsla(${hue}, 90%, 55%, ${0.12 * (1 - t / duration)})`;
        ctx.fillRect(0, 0, w, h);
      }
      for (const p of parts) {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vr;
        if (kind !== "matcha") p.vy += 0.35;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = Math.max(0, 1 - t / duration);
        if (kind === "matcha") {
          ctx.font = `${p.r}px serif`;
          ctx.fillText("🍵", 0, 0);
        } else {
          ctx.fillStyle = p.c;
          ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r);
        }
        ctx.restore();
      }
      if (t < duration) raf = requestAnimationFrame(frame);
      else onDone();
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [kind, onDone]);

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-[79] h-full w-full" />;
}
