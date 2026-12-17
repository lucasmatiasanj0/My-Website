"use client";

import { useEffect, useState, type KeyboardEvent } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Locale } from "@/i18n/config";
import { PUZZLES, runInWorker, type PuzzleId, type TestResult } from "@/lib/bug-puzzles";

const EASE = [0.16, 1, 0.3, 1] as const;
const STORAGE_KEY = "bug-challenges-solved";

type Strings = {
  title: string;
  intro: string;
  solved: (n: number, total: number) => string;
  run: string;
  running: string;
  hint: string;
  hideHint: string;
  solution: string;
  reset: string;
  allPass: string;
  timeout: string;
  editorLabel: string;
  puzzles: Record<PuzzleId, { title: string; story: string; hint: string; tests: string[] }>;
};

const STRINGS: Record<Locale, Strings> = {
  en: {
    title: "Fix the bug",
    intro: "Three small bugs I've met in real code. Edit the function, run the tests, make them green.",
    solved: (n, total) => `${n}/${total} solved`,
    run: "Run tests",
    running: "Running…",
    hint: "Show hint",
    hideHint: "Hide hint",
    solution: "Show solution",
    reset: "Reset",
    allPass: "All tests pass. Nice fix!",
    timeout: "Your code took longer than 1 second, so it was stopped. Infinite loop?",
    editorLabel: "Code editor",
    puzzles: {
      sum: {
        title: "1. The missing number",
        story: "This function should add up every number in a list. It doesn't.",
        hint: "Count how many times the loop runs for a list of 3 numbers.",
        tests: ["sum([1, 2, 3]) is 6", "sum([]) is 0", "sum([5]) is 5"],
      },
      transfer: {
        title: "2. The disappearing money",
        story:
          "Two transfers arrive at the same time and money vanishes. I fixed this kind of race condition in real transaction code at Sumcap.",
        hint: "Both transfers read the balance before either one writes it. Make them run one after the other.",
        tests: ["Two transfers, one after the other", "Two transfers at the same time", "Five transfers at the same time"],
      },
      memoize: {
        title: "3. The lazy cache",
        story: "memoize() should remember results so a slow function isn't called twice with the same input.",
        hint: "The cache only has room for one answer. Key it by the arguments.",
        tests: [
          "Different inputs give different answers",
          "Same input is only computed once",
          "Arguments like (1, 22) and (12, 2) don't mix up",
        ],
      },
    },
  },
  pt: {
    title: "Corrige o bug",
    intro: "Três pequenos bugs que encontrei em código real. Edita a função, corre os testes e põe-nos a verde.",
    solved: (n, total) => `${n}/${total} resolvidos`,
    run: "Correr testes",
    running: "A correr…",
    hint: "Ver pista",
    hideHint: "Esconder pista",
    solution: "Ver solução",
    reset: "Repor",
    allPass: "Todos os testes passam. Boa!",
    timeout: "O teu código demorou mais de 1 segundo e foi parado. Um ciclo infinito?",
    editorLabel: "Editor de código",
    puzzles: {
      sum: {
        title: "1. O número que falta",
        story: "Esta função devia somar todos os números de uma lista. Não soma.",
        hint: "Conta quantas vezes o ciclo corre para uma lista de 3 números.",
        tests: ["sum([1, 2, 3]) dá 6", "sum([]) dá 0", "sum([5]) dá 5"],
      },
      transfer: {
        title: "2. O dinheiro que desaparece",
        story:
          "Chegam duas transferências ao mesmo tempo e desaparece dinheiro. Corrigi este tipo de race condition em código real de transações na Sumcap.",
        hint: "As duas transferências leem o saldo antes de qualquer uma o escrever. Faz com que corram uma de cada vez.",
        tests: ["Duas transferências, uma a seguir à outra", "Duas transferências ao mesmo tempo", "Cinco transferências ao mesmo tempo"],
      },
      memoize: {
        title: "3. A cache preguiçosa",
        story: "A memoize() devia guardar resultados para que uma função lenta não seja chamada duas vezes com o mesmo input.",
        hint: "A cache só tem espaço para uma resposta. Usa os argumentos como chave.",
        tests: [
          "Inputs diferentes dão respostas diferentes",
          "O mesmo input só é calculado uma vez",
          "Argumentos como (1, 22) e (12, 2) não se misturam",
        ],
      },
    },
  },
  fr: {
    title: "Corrige le bug",
    intro: "Trois petits bugs rencontrés dans du vrai code. Modifie la fonction, lance les tests, passe-les au vert.",
    solved: (n, total) => `${n}/${total} résolus`,
    run: "Lancer les tests",
    running: "En cours…",
    hint: "Voir l'indice",
    hideHint: "Masquer l'indice",
    solution: "Voir la solution",
    reset: "Réinitialiser",
    allPass: "Tous les tests passent. Bien joué !",
    timeout: "Ton code a mis plus d'une seconde, il a été arrêté. Une boucle infinie ?",
    editorLabel: "Éditeur de code",
    puzzles: {
      sum: {
        title: "1. Le nombre manquant",
        story: "Cette fonction devrait additionner tous les nombres d'une liste. Ce n'est pas le cas.",
        hint: "Compte combien de fois la boucle tourne pour une liste de 3 nombres.",
        tests: ["sum([1, 2, 3]) vaut 6", "sum([]) vaut 0", "sum([5]) vaut 5"],
      },
      transfer: {
        title: "2. L'argent qui disparaît",
        story:
          "Deux virements arrivent en même temps et de l'argent disparaît. J'ai corrigé ce genre de race condition dans du vrai code de transactions chez Sumcap.",
        hint: "Les deux virements lisent le solde avant que l'un d'eux ne l'écrive. Fais-les passer l'un après l'autre.",
        tests: ["Deux virements, l'un après l'autre", "Deux virements en même temps", "Cinq virements en même temps"],
      },
      memoize: {
        title: "3. Le cache paresseux",
        story: "memoize() devrait retenir les résultats pour qu'une fonction lente ne soit pas appelée deux fois avec la même entrée.",
        hint: "Le cache n'a de place que pour une réponse. Utilise les arguments comme clé.",
        tests: [
          "Des entrées différentes donnent des réponses différentes",
          "Une même entrée n'est calculée qu'une fois",
          "Des arguments comme (1, 22) et (12, 2) ne se mélangent pas",
        ],
      },
    },
  },
};

function loadSolved(): PuzzleId[] {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]") as string[];
    return parsed.filter((id): id is PuzzleId => PUZZLES.some((p) => p.id === id));
  } catch {
    return [];
  }
}

export function BugChallenges({ locale }: { locale: Locale }) {
  const s = STRINGS[locale] ?? STRINGS.en;
  const reduce = useReducedMotion();
  const [solved, setSolved] = useState<PuzzleId[]>([]);

  useEffect(() => setSolved(loadSolved()), []);

  const markSolved = (id: PuzzleId) =>
    setSolved((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        /* storage unavailable: progress lasts for this visit only */
      }
      return next;
    });

  return (
    <section id="challenges" className="px-6 py-32">
      <div className="mx-auto max-w-4xl">
        <div className="mb-12 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-balance text-2xl font-semibold tracking-tight text-foreground sm:text-4xl">{s.title}</h2>
            <p className="mt-3 max-w-xl text-muted-foreground">{s.intro}</p>
          </div>
          <p className="rounded-full border border-brand/50 px-4 py-1.5 text-sm font-medium text-foreground" data-testid="solved-counter">
            {s.solved(solved.length, PUZZLES.length)}
          </p>
        </div>

        <div className="space-y-4">
          {PUZZLES.map((p, i) => (
            <motion.div
              key={p.id}
              initial={reduce ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.7, delay: i * 0.08, ease: EASE }}
            >
              <PuzzleCard id={p.id} strings={s} solved={solved.includes(p.id)} onSolved={() => markSolved(p.id)} />
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

function PuzzleCard({
  id,
  strings: s,
  solved,
  onSolved,
}: {
  id: PuzzleId;
  strings: Strings;
  solved: boolean;
  onSolved: () => void;
}) {
  const puzzle = PUZZLES.find((p) => p.id === id)!;
  const text = s.puzzles[id];
  const [code, setCode] = useState(puzzle.buggy);
  const [results, setResults] = useState<TestResult[] | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [running, setRunning] = useState(false);
  const [showHint, setShowHint] = useState(false);

  const run = async () => {
    setRunning(true);
    setTimedOut(false);
    const out = await runInWorker(code, puzzle.tests);
    setRunning(false);
    if (out === "timeout") {
      setTimedOut(true);
      setResults(puzzle.tests.map(() => ({ ok: false })));
      return;
    }
    setResults(out);
    if (out.every((r) => r.ok)) onSolved();
  };

  // Tab inserts two spaces instead of leaving the editor; Shift+Tab still moves focus.
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== "Tab" || e.shiftKey) return;
    e.preventDefault();
    const el = e.currentTarget;
    const { selectionStart: start, selectionEnd: end } = el;
    setCode(code.slice(0, start) + "  " + code.slice(end));
    requestAnimationFrame(() => el.setSelectionRange(start + 2, start + 2));
  };

  const allPass = results?.every((r) => r.ok) ?? false;
  const lines = code.split("\n").length;

  return (
    <article
      className={`rounded-2xl border bg-card p-6 transition-colors md:p-8 ${solved ? "border-brand/50" : "border-border"}`}
      data-puzzle={id}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-lg font-semibold tracking-tight text-foreground">{text.title}</h3>
          <p className="mt-1 text-sm text-muted-foreground">{text.story}</p>
        </div>
        {solved && (
          <span className="shrink-0 text-xl" aria-hidden>
            ✅
          </span>
        )}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <textarea
          aria-label={`${s.editorLabel}: ${text.title}`}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          onKeyDown={onKeyDown}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          rows={Math.min(Math.max(lines + 1, 8), 18)}
          className="w-full resize-y rounded-xl border border-border bg-background/70 p-4 font-mono text-[13px] leading-relaxed text-foreground outline-none focus:border-brand/60"
        />

        <div className="flex flex-col">
          <ul className="space-y-2" aria-live="polite">
            {text.tests.map((name, i) => {
              const r = results?.[i];
              return (
                <li key={name} className="flex gap-2.5 text-sm" data-test-state={r ? (r.ok ? "pass" : "fail") : "idle"}>
                  <span
                    aria-hidden
                    className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${
                      !r ? "bg-muted-foreground/30" : r.ok ? "bg-green-500" : "bg-red-500"
                    }`}
                  />
                  <span className={r ? (r.ok ? "text-foreground" : "text-red-500 dark:text-red-400") : "text-muted-foreground"}>
                    {name}
                    {r?.error && <span className="block font-mono text-xs text-muted-foreground">{r.error}</span>}
                  </span>
                </li>
              );
            })}
          </ul>

          {timedOut && <p className="mt-3 text-sm text-red-500 dark:text-red-400">{s.timeout}</p>}
          {allPass && <p className="mt-3 text-sm font-medium text-brand">{s.allPass}</p>}
          {showHint && <p className="mt-3 rounded-lg bg-muted/60 p-3 text-sm text-muted-foreground">💡 {text.hint}</p>}

          <div className="mt-auto flex flex-wrap gap-2 pt-5">
            <button
              type="button"
              onClick={run}
              disabled={running}
              className="rounded-full bg-foreground px-5 py-2 text-sm font-medium text-background transition hover:opacity-90 disabled:opacity-60"
            >
              {running ? s.running : s.run}
            </button>
            <button
              type="button"
              onClick={() => setShowHint((h) => !h)}
              className="rounded-full border border-border px-4 py-2 text-sm text-foreground transition hover:border-brand/60"
            >
              {showHint ? s.hideHint : s.hint}
            </button>
            <button
              type="button"
              onClick={() => {
                setCode(puzzle.solution);
                setResults(null);
                setTimedOut(false);
              }}
              className="rounded-full border border-border px-4 py-2 text-sm text-foreground transition hover:border-brand/60"
            >
              {s.solution}
            </button>
            <button
              type="button"
              onClick={() => {
                setCode(puzzle.buggy);
                setResults(null);
                setTimedOut(false);
              }}
              className="rounded-full px-3 py-2 text-sm text-muted-foreground transition hover:text-foreground"
            >
              {s.reset}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
