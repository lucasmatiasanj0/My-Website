"use client";

import { FormEvent, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Locale } from "@/i18n/config";
import { schemaText } from "@/lib/career-data";

/**
 * Text-to-SQL playground: a visitor asks about Lucas's career in plain language,
 * a model turns it into SQL, and a small read-only engine runs it on his career data.
 * Strings live here so the main translation files stay untouched.
 */

const EASE = [0.16, 1, 0.3, 1] as const;

const STRINGS: Record<
  Locale,
  {
    title: string;
    subtitle: string;
    placeholder: string;
    ask: string;
    asking: string;
    examples: string[];
    generatedSql: string;
    results: string;
    noRows: string;
    rows: (n: number) => string;
    schema: string;
    errors: Record<string, string>;
  }
> = {
  en: {
    title: "Ask my career in SQL",
    subtitle:
      "My master's thesis turned questions into SQL. Try it here: ask anything about my jobs, projects, skills or awards, and see the query the model writes and what it returns.",
    placeholder: "e.g. Which projects used React?",
    ask: "Run",
    asking: "Thinking…",
    examples: [
      "Which projects used React?",
      "Where did Lucas work in 2025?",
      "Which hackathons did he win?",
      "How many backend skills does he have?",
    ],
    generatedSql: "Generated SQL",
    results: "Result",
    noRows: "The query ran, but nothing matched.",
    rows: (n) => (n === 1 ? "1 row" : `${n} rows`),
    schema: "See the tables",
    errors: {
      not_configured: "The playground isn't switched on right now. Try the chat assistant instead.",
      rate_limited: "Easy there! Too many questions in a minute. Try again shortly.",
      unavailable: "The model is unavailable right now. Please try again.",
      invalid_sql: "The model wrote a query this playground can't run:",
      bad_request: "Type a question first.",
      network: "Something went wrong. Check your connection and try again.",
    },
  },
  pt: {
    title: "Pergunta pela minha carreira em SQL",
    subtitle:
      "A minha tese de mestrado transformava perguntas em SQL. Experimenta aqui: pergunta o que quiseres sobre os meus empregos, projetos, competências ou prémios, e vê a query que o modelo escreve e o que devolve.",
    placeholder: "ex.: Que projetos usaram React?",
    ask: "Executar",
    asking: "A pensar…",
    examples: [
      "Que projetos usaram React?",
      "Onde é que o Lucas trabalhou em 2025?",
      "Que hackathons ganhou?",
      "Quantas competências de backend tem?",
    ],
    generatedSql: "SQL gerado",
    results: "Resultado",
    noRows: "A query correu, mas não encontrou nada.",
    rows: (n) => (n === 1 ? "1 linha" : `${n} linhas`),
    schema: "Ver as tabelas",
    errors: {
      not_configured: "O playground não está ligado neste momento. Experimenta o assistente de chat.",
      rate_limited: "Calma! Demasiadas perguntas num minuto. Tenta daqui a pouco.",
      unavailable: "O modelo não está disponível neste momento. Tenta outra vez.",
      invalid_sql: "O modelo escreveu uma query que este playground não consegue executar:",
      bad_request: "Escreve primeiro uma pergunta.",
      network: "Algo correu mal. Verifica a ligação e tenta outra vez.",
    },
  },
  fr: {
    title: "Interroge ma carrière en SQL",
    subtitle:
      "Mon mémoire de master transformait des questions en SQL. Essaie ici : pose une question sur mes postes, projets, compétences ou prix, et vois la requête écrite par le modèle et ce qu'elle renvoie.",
    placeholder: "ex. : Quels projets utilisent React ?",
    ask: "Exécuter",
    asking: "Réflexion…",
    examples: [
      "Quels projets utilisent React ?",
      "Où Lucas a-t-il travaillé en 2025 ?",
      "Quels hackathons a-t-il gagnés ?",
      "Combien de compétences backend a-t-il ?",
    ],
    generatedSql: "SQL généré",
    results: "Résultat",
    noRows: "La requête a tourné, mais rien ne correspond.",
    rows: (n) => (n === 1 ? "1 ligne" : `${n} lignes`),
    schema: "Voir les tables",
    errors: {
      not_configured: "Le playground n'est pas activé pour le moment. Essaie plutôt l'assistant de chat.",
      rate_limited: "Doucement ! Trop de questions en une minute. Réessaie dans un instant.",
      unavailable: "Le modèle est indisponible pour le moment. Réessaie.",
      invalid_sql: "Le modèle a écrit une requête que ce playground ne peut pas exécuter :",
      bad_request: "Écris d'abord une question.",
      network: "Un problème est survenu. Vérifie ta connexion et réessaie.",
    },
  },
};

type Answer = {
  sql?: string;
  columns?: string[];
  rows?: (string | number | null)[][];
  error?: string;
  detail?: string;
};

const SQL_KEYWORDS =
  /\b(SELECT|DISTINCT|FROM|JOIN|INNER|ON|WHERE|AND|OR|NOT|LIKE|ORDER|BY|ASC|DESC|LIMIT|AS|COUNT|IS|NULL)\b/gi;

/** Light keyword highlighting for the generated SQL (text only, no HTML injection). */
function HighlightedSql({ sql }: { sql: string }) {
  const parts: { text: string; kw: boolean; str: boolean }[] = [];
  const re = new RegExp(`('(?:[^']|'')*')|${SQL_KEYWORDS.source}`, "gi");
  let last = 0;
  for (const m of sql.matchAll(re)) {
    if (m.index! > last) parts.push({ text: sql.slice(last, m.index), kw: false, str: false });
    parts.push({ text: m[0], kw: !m[1], str: !!m[1] });
    last = m.index! + m[0].length;
  }
  if (last < sql.length) parts.push({ text: sql.slice(last), kw: false, str: false });
  return (
    <code>
      {parts.map((p, i) => (
        <span key={i} className={p.kw ? "font-semibold text-brand" : p.str ? "text-amber-600 dark:text-amber-300" : undefined}>
          {p.text}
        </span>
      ))}
    </code>
  );
}

export function SqlPlayground({ locale }: { locale: Locale }) {
  const s = STRINGS[locale] ?? STRINGS.en;
  const reduce = useReducedMotion();
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [answer, setAnswer] = useState<Answer | null>(null);

  const ask = async (q: string) => {
    const text = q.trim();
    if (!text || loading) return;
    setQuestion(text);
    setLoading(true);
    setAnswer(null);
    try {
      const res = await fetch("/api/sql", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ question: text, locale }),
      });
      const data = (await res.json().catch(() => ({ error: "network" }))) as Answer;
      setAnswer(res.ok ? data : { ...data, error: data.error ?? "network" });
    } catch {
      setAnswer({ error: "network" });
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void ask(question);
  };

  const rise = {
    initial: reduce ? false : { opacity: 0, y: 24 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.2 },
    transition: { duration: 0.7, ease: EASE },
  };

  return (
    <section id="sql-playground" className="px-6 py-32">
      <motion.div {...rise} className="mx-auto max-w-4xl">
        <h2 className="text-balance text-2xl font-semibold tracking-tight text-foreground sm:text-4xl">{s.title}</h2>
        <p className="mt-4 max-w-2xl text-pretty text-muted-foreground">{s.subtitle}</p>

        <div className="mt-10 rounded-2xl border border-border bg-card p-5 md:p-7">
          <form onSubmit={onSubmit} className="flex flex-col gap-3 sm:flex-row">
            <label htmlFor="sql-question" className="sr-only">
              {s.placeholder}
            </label>
            <input
              id="sql-question"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={s.placeholder}
              maxLength={300}
              autoComplete="off"
              className="min-w-0 flex-1 rounded-full border border-border bg-background px-5 py-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-brand/60"
            />
            <button
              type="submit"
              disabled={loading || !question.trim()}
              className="rounded-full bg-foreground px-6 py-3 text-sm font-medium text-background transition hover:opacity-90 disabled:opacity-50"
            >
              {loading ? s.asking : s.ask}
            </button>
          </form>

          <div className="mt-4 flex flex-wrap gap-2">
            {s.examples.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => void ask(ex)}
                disabled={loading}
                className="rounded-full border border-border bg-card/60 px-3.5 py-1.5 text-xs font-medium text-muted-foreground transition hover:-translate-y-0.5 hover:border-brand/50 hover:text-foreground disabled:opacity-50"
              >
                {ex}
              </button>
            ))}
          </div>

          <div aria-live="polite">
            {loading && (
              <div className="mt-6 space-y-2" aria-hidden>
                <div className="h-10 animate-pulse rounded-xl bg-muted" />
                <div className="h-24 animate-pulse rounded-xl bg-muted/60" />
              </div>
            )}

            {answer?.sql && (
              <div className="mt-6">
                <p className="mb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">{s.generatedSql}</p>
                <pre className="overflow-x-auto whitespace-pre-wrap break-words rounded-xl border border-border bg-background p-4 font-mono text-xs leading-relaxed text-foreground sm:text-sm">
                  <HighlightedSql sql={answer.sql} />
                </pre>
              </div>
            )}

            {answer?.error && (
              <p className="mt-6 rounded-xl border border-border bg-muted/50 p-4 text-sm text-muted-foreground">
                {s.errors[answer.error] ?? s.errors.network}
                {answer.detail && <span className="mt-1 block font-mono text-xs">{answer.detail}</span>}
              </p>
            )}

            {answer?.columns && answer.rows && (
              <div className="mt-6">
                <p className="mb-2 flex items-baseline justify-between text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  <span>{s.results}</span>
                  <span className="normal-case tracking-normal">{s.rows(answer.rows.length)}</span>
                </p>
                {answer.rows.length === 0 ? (
                  <p className="rounded-xl border border-border p-4 text-sm text-muted-foreground">{s.noRows}</p>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-border">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-muted/60">
                        <tr>
                          {answer.columns.map((c, i) => (
                            <th key={`${c}-${i}`} className="whitespace-nowrap px-4 py-2.5 font-mono text-xs font-medium text-muted-foreground">
                              {c}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {answer.rows.map((row, r) => (
                          <tr key={r} className="border-t border-border">
                            {row.map((cell, c) => (
                              <td key={c} className="px-4 py-2.5 align-top text-foreground">
                                {cell === null ? <span className="text-muted-foreground">NULL</span> : String(cell)}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>

          <details className="group mt-6 border-t border-border pt-4">
            <summary className="cursor-pointer list-none text-sm text-muted-foreground transition hover:text-foreground">
              <span className="mr-1.5 inline-block transition group-open:rotate-90">›</span>
              {s.schema}
            </summary>
            <pre className="mt-3 overflow-x-auto rounded-xl border border-border bg-background p-4 font-mono text-xs leading-relaxed text-muted-foreground">
              {schemaText()}
            </pre>
          </details>
        </div>
      </motion.div>
    </section>
  );
}
