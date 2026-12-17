"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { useTheme } from "next-themes";
import { Locale } from "@/i18n/config";

/**
 * Terminal mode: press ` (backtick) or click the >_ button to open a small shell
 * with commands about Lucas. Strings live here so the main translation files stay untouched.
 */

const LINKS = {
  github: "https://github.com/lucasmatiasanj0",
  linkedin: "https://www.linkedin.com/in/lucasanjo",
  cv: "/Lucas-Matias-Neto-Anjo-CV.pdf",
  portfolio: "https://lucasanjo.vercel.app",
} as const;

const EMAIL = "lucasmatiasanjo@gmail.com";

type ProjectId = "rtx-1000" | "portfolio" | "swap3" | "checkmate" | "sonae-chatbot";
const PROJECT_IDS: ProjectId[] = ["rtx-1000", "portfolio", "swap3", "checkmate", "sonae-chatbot"];

interface Strings {
  open: string;
  title: string;
  welcome: string;
  help: [string, string][];
  whoami: string[];
  ls: { sections: string; projects: string };
  cv: string[];
  projects: Record<ProjectId, string[]>;
  catUsage: string;
  noSuchFile: (f: string) => string;
  openUsage: string;
  opening: (what: string) => string;
  cdNoDir: (d: string) => string;
  cdNotDir: (d: string) => string;
  cdSection: (s: string) => string;
  contactDir: string[];
  sectionLs: string;
  theme: (mode: string) => string;
  hire: string[];
  sudo: string;
  notFound: (cmd: string) => string;
  close: string;
}

const STRINGS: Record<Locale, Strings> = {
  en: {
    open: "Open terminal",
    title: "lucas@portfolio: ~",
    welcome: "Welcome! Type `help` to see what you can do.",
    help: [
      ["help", "show this list"],
      ["whoami", "who is Lucas"],
      ["ls", "list what's in this folder"],
      ["cd <folder>", "go to a section of the page, or into projects"],
      ["cd ..", "go back up"],
      ["pwd", "where am I"],
      ["cat cv", "short CV"],
      ["cat <project>", "read about a project"],
      ["open <github|linkedin|cv|portfolio>", "open a link"],
      ["cd contact", "how to reach me"],
      ["theme", "toggle light / dark"],
      ["clear", "clear the screen"],
      ["sudo hire lucas", "try it 😉"],
    ],
    whoami: [
      "Lucas Matias Neto Anjo, software engineer in Coimbra, Portugal.",
      "Backend-heavy TypeScript, plus AI features: RAG, text-to-SQL and agents.",
      "MSc in Software Engineering and Information Systems, University of Coimbra.",
    ],
    ls: { sections: "folders:", projects: "files:" },
    cv: [
      "EXPERIENCE",
      "  2024–2026  Sumcap (pett.ai): TypeScript services, concurrent transactions, Redis, Google Cloud",
      "  2024–2025  Sonae MC: thesis, GPT-4o assistant with RAG + text-to-SQL",
      "  2023–2024  jeKnowledge: full-stack apps with Django and React",
      "  2024       Sapient Studio: founding engineer, real-time pose estimation backend",
      "  2022–2023  Subvisual: blockchain engineer apprentice",
      "EDUCATION",
      "  MSc + BSc, University of Coimbra",
      "Full CV: open cv",
    ],
    projects: {
      "rtx-1000": ["RTX-1000: native remix-effects station for DJs, standalone and VST3.", "C++20 · JUCE · low-latency DSP locked to a BPM clock."],
      portfolio: ["This website, with an AI assistant that answers in 3 languages.", "Next.js · TypeScript · OpenRouter · LinkedIn sign-in."],
      swap3: ["Swap3: pay with any token through NEAR in one transaction.", "Best NEAR project + 2nd best DeFi at Activate x Wormhole Miami 2022."],
      checkmate: ["CheckMate: browser extension that fact-checks a page against trusted sources.", "2nd place at Shift APPens 2024."],
      "sonae-chatbot": ["Enterprise architecture assistant for Sonae MC (master's thesis).", "GPT-4o on Azure · query rewriting · text-to-SQL · RAG over ChromaDB."],
    },
    catUsage: "usage: cat cv | cat <project>   (try: ls)",
    noSuchFile: (f) => `cat: ${f}: no such file. Try ls.`,
    openUsage: "usage: open <github|linkedin|cv|portfolio>",
    opening: (w) => `opening ${w}…`,
    cdNoDir: (d) => `cd: ${d}: no such directory. Try ls.`,
    cdNotDir: (d) => `cd: ${d}: not a directory. Try cat ${d}.`,
    cdSection: (sec) => `→ taking you to ${sec}…`,
    contactDir: [`email: ${EMAIL}`, "Taking you to the contact form…"],
    sectionLs: "This folder is a section of the page. cd .. to go back.",
    theme: (m) => `theme set to ${m}`,
    hire: ["[sudo] password for recruiter: ********", "✔ permission granted", "🎉 Great choice. Let's talk: " + EMAIL],
    sudo: "sudo: only one thing is allowed here… try `sudo hire lucas`",
    notFound: (c) => `${c}: command not found. Type help.`,
    close: "Close terminal",
  },
  pt: {
    open: "Abrir terminal",
    title: "lucas@portfolio: ~",
    welcome: "Bem-vindo! Escreve `help` para veres o que podes fazer.",
    help: [
      ["help", "mostra esta lista"],
      ["whoami", "quem é o Lucas"],
      ["ls", "lista o que há nesta pasta"],
      ["cd <pasta>", "vai para uma secção da página, ou para projects"],
      ["cd ..", "volta para cima"],
      ["pwd", "onde estou"],
      ["cat cv", "CV resumido"],
      ["cat <projeto>", "lê sobre um projeto"],
      ["open <github|linkedin|cv|portfolio>", "abre uma ligação"],
      ["cd contact", "como falar comigo"],
      ["theme", "alterna claro / escuro"],
      ["clear", "limpa o ecrã"],
      ["sudo hire lucas", "experimenta 😉"],
    ],
    whoami: [
      "Lucas Matias Neto Anjo, engenheiro de software em Coimbra, Portugal.",
      "Backend em TypeScript e funcionalidades de IA: RAG, text-to-SQL e agentes.",
      "Mestrado em Engenharia de Software e Sistemas de Informação, Universidade de Coimbra.",
    ],
    ls: { sections: "pastas:", projects: "ficheiros:" },
    cv: [
      "EXPERIÊNCIA",
      "  2024–2026  Sumcap (pett.ai): serviços em TypeScript, transações concorrentes, Redis, Google Cloud",
      "  2024–2025  Sonae MC: tese, assistente GPT-4o com RAG + text-to-SQL",
      "  2023–2024  jeKnowledge: aplicações full-stack com Django e React",
      "  2024       Sapient Studio: founding engineer, backend de estimação de pose em tempo real",
      "  2022–2023  Subvisual: aprendiz de engenharia blockchain",
      "FORMAÇÃO",
      "  Mestrado + Licenciatura, Universidade de Coimbra",
      "CV completo: open cv",
    ],
    projects: {
      "rtx-1000": ["RTX-1000: estação de efeitos de remix para DJs, standalone e VST3.", "C++20 · JUCE · DSP de baixa latência sincronizado com o BPM."],
      portfolio: ["Este site, com um assistente de IA que responde em 3 línguas.", "Next.js · TypeScript · OpenRouter · início de sessão com LinkedIn."],
      swap3: ["Swap3: pagar com qualquer token através da NEAR numa só transação.", "Melhor projeto NEAR + 2.º melhor DeFi no Activate x Wormhole Miami 2022."],
      checkmate: ["CheckMate: extensão que verifica os factos de uma página com fontes fidedignas.", "2.º lugar no Shift APPens 2024."],
      "sonae-chatbot": ["Assistente de arquitetura empresarial para a Sonae MC (tese de mestrado).", "GPT-4o na Azure · reescrita de perguntas · text-to-SQL · RAG com ChromaDB."],
    },
    catUsage: "uso: cat cv | cat <projeto>   (experimenta: ls)",
    noSuchFile: (f) => `cat: ${f}: ficheiro não encontrado. Experimenta ls.`,
    openUsage: "uso: open <github|linkedin|cv|portfolio>",
    opening: (w) => `a abrir ${w}…`,
    cdNoDir: (d) => `cd: ${d}: pasta não encontrada. Experimenta ls.`,
    cdNotDir: (d) => `cd: ${d}: não é uma pasta. Experimenta cat ${d}.`,
    cdSection: (sec) => `→ a levar-te para ${sec}…`,
    contactDir: [`email: ${EMAIL}`, "A levar-te para o formulário de contacto…"],
    sectionLs: "Esta pasta é uma secção da página. cd .. para voltar.",
    theme: (m) => `tema alterado para ${m}`,
    hire: ["[sudo] palavra-passe do recrutador: ********", "✔ permissão concedida", "🎉 Ótima escolha. Vamos falar: " + EMAIL],
    sudo: "sudo: só uma coisa é permitida aqui… experimenta `sudo hire lucas`",
    notFound: (c) => `${c}: comando não encontrado. Escreve help.`,
    close: "Fechar terminal",
  },
  fr: {
    open: "Ouvrir le terminal",
    title: "lucas@portfolio: ~",
    welcome: "Bienvenue ! Tape `help` pour voir ce que tu peux faire.",
    help: [
      ["help", "affiche cette liste"],
      ["whoami", "qui est Lucas"],
      ["ls", "liste le contenu de ce dossier"],
      ["cd <dossier>", "aller à une section de la page, ou dans projects"],
      ["cd ..", "remonter"],
      ["pwd", "où suis-je"],
      ["cat cv", "CV résumé"],
      ["cat <projet>", "lire sur un projet"],
      ["open <github|linkedin|cv|portfolio>", "ouvrir un lien"],
      ["cd contact", "comment me joindre"],
      ["theme", "basculer clair / sombre"],
      ["clear", "effacer l'écran"],
      ["sudo hire lucas", "essaie 😉"],
    ],
    whoami: [
      "Lucas Matias Neto Anjo, ingénieur logiciel à Coimbra, Portugal.",
      "Backend TypeScript et fonctionnalités IA : RAG, text-to-SQL et agents.",
      "Master en génie logiciel et systèmes d'information, Université de Coimbra.",
    ],
    ls: { sections: "dossiers :", projects: "fichiers :" },
    cv: [
      "EXPÉRIENCE",
      "  2024–2026  Sumcap (pett.ai) : services TypeScript, transactions concurrentes, Redis, Google Cloud",
      "  2024–2025  Sonae MC : mémoire, assistant GPT-4o avec RAG + text-to-SQL",
      "  2023–2024  jeKnowledge : applications full-stack Django et React",
      "  2024       Sapient Studio : founding engineer, backend d'estimation de pose en temps réel",
      "  2022–2023  Subvisual : apprenti ingénieur blockchain",
      "FORMATION",
      "  Master + Licence, Université de Coimbra",
      "CV complet : open cv",
    ],
    projects: {
      "rtx-1000": ["RTX-1000 : station d'effets de remix pour DJ, standalone et VST3.", "C++20 · JUCE · DSP basse latence calé sur le BPM."],
      portfolio: ["Ce site, avec un assistant IA qui répond en 3 langues.", "Next.js · TypeScript · OpenRouter · connexion LinkedIn."],
      swap3: ["Swap3 : payer avec n'importe quel token via NEAR en une transaction.", "Meilleur projet NEAR + 2e meilleur DeFi à Activate x Wormhole Miami 2022."],
      checkmate: ["CheckMate : extension qui vérifie les faits d'une page avec des sources fiables.", "2e place au Shift APPens 2024."],
      "sonae-chatbot": ["Assistant d'architecture d'entreprise pour Sonae MC (mémoire de master).", "GPT-4o sur Azure · réécriture de requêtes · text-to-SQL · RAG avec ChromaDB."],
    },
    catUsage: "usage : cat cv | cat <projet>   (essaie : ls)",
    noSuchFile: (f) => `cat : ${f} : fichier introuvable. Essaie ls.`,
    openUsage: "usage : open <github|linkedin|cv|portfolio>",
    opening: (w) => `ouverture de ${w}…`,
    cdNoDir: (d) => `cd : ${d} : dossier introuvable. Essaie ls.`,
    cdNotDir: (d) => `cd : ${d} : n'est pas un dossier. Essaie cat ${d}.`,
    cdSection: (sec) => `→ direction ${sec}…`,
    contactDir: [`email : ${EMAIL}`, "Direction le formulaire de contact…"],
    sectionLs: "Ce dossier est une section de la page. cd .. pour revenir.",
    theme: (m) => `thème : ${m}`,
    hire: ["[sudo] mot de passe du recruteur : ********", "✔ permission accordée", "🎉 Excellent choix. Parlons-en : " + EMAIL],
    sudo: "sudo : une seule chose est autorisée ici… essaie `sudo hire lucas`",
    notFound: (c) => `${c} : commande introuvable. Tape help.`,
    close: "Fermer le terminal",
  },
};

const SECTIONS = ["about", "skills", "experience", "hackathons", "contact"];
/** `contact` used to be its own command; it is now `cd contact`, like every other section. */
const COMMANDS = ["help", "whoami", "ls", "cd", "pwd", "cat", "open", "theme", "clear", "sudo", "exit"];
/** Folders: home holds the page sections plus projects/. */
const DIRS = [...SECTIONS, "projects"];

/** Resolve a cd path against the current folder. Returns the folder ("" is home) or null. */
function resolveDir(cwd: string, target: string): string | null {
  const parts = target.startsWith("~") || target.startsWith("/") ? [] : cwd ? [cwd] : [];
  for (const seg of target.replace(/^~\/?|^\//, "").split("/")) {
    if (!seg || seg === ".") continue;
    if (seg === "..") parts.pop();
    else parts.push(seg);
  }
  if (parts.length === 0) return "";
  if (parts.length === 1 && DIRS.includes(parts[0])) return parts[0];
  return null;
}

type Line = { kind: "in" | "out" | "ok" | "err"; text: string; cwd?: string };

const isTyping = (el: EventTarget | null) =>
  el instanceof HTMLElement && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName));

export function TerminalMode({ locale }: { locale: Locale }) {
  const s = STRINGS[locale] ?? STRINGS.en;
  const reduce = useReducedMotion();
  const { resolvedTheme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const [cwd, setCwd] = useState("");
  const [lines, setLines] = useState<Line[]>([{ kind: "ok", text: s.welcome }]);
  const [input, setInput] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [histIdx, setHistIdx] = useState<number | null>(null);
  const [celebrate, setCelebrate] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  const openTerminal = useCallback(() => {
    returnFocus.current = document.activeElement as HTMLElement | null;
    setOpen(true);
  }, []);

  const closeTerminal = useCallback(() => {
    setOpen(false);
    requestAnimationFrame(() => returnFocus.current?.focus?.());
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "`" && !open && !isTyping(e.target)) {
        e.preventDefault();
        openTerminal();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, openTerminal]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [lines, open]);

  const run = (raw: string) => {
    const cmdLine = raw.trim();
    const out: Line[] = [{ kind: "in", text: cmdLine, cwd }];
    const [cmd = "", ...args] = cmdLine.split(/\s+/);
    const arg = args.join(" ").toLowerCase();
    const say = (text: string, kind: Line["kind"] = "out") => out.push({ kind, text });

    switch (cmd.toLowerCase()) {
      case "":
        break;
      case "help": {
        const width = Math.max(...s.help.map(([c]) => c.length));
        s.help.forEach(([c, d]) => say(`${c.padEnd(width + 2)}${d}`));
        break;
      }
      case "whoami":
        s.whoami.forEach((l) => say(l));
        break;
      case "ls": {
        const dir = arg ? resolveDir(cwd, arg) : cwd;
        if (dir === null) say(s.cdNoDir(arg), "err");
        else if (dir === "") {
          say(`${s.ls.sections}  ${DIRS.map((d) => `${d}/`).join("  ")}`);
          say(`${s.ls.projects}  cv`);
        } else if (dir === "projects") say(PROJECT_IDS.join("  "));
        else say(s.sectionLs);
        break;
      }
      case "pwd":
        say(`/home/lucas${cwd ? `/${cwd}` : ""}`);
        break;
      case "cd": {
        const target = arg || "~";
        const dir = resolveDir(cwd, target);
        const file = target.replace(/^(\.\/|~\/)/, "").replace(/^projects\//, "");
        if (dir === null) {
          const isFile = file === "cv" || (PROJECT_IDS as string[]).includes(file);
          say(isFile ? s.cdNotDir(target) : s.cdNoDir(target), "err");
          break;
        }
        setCwd(dir);
        if ((SECTIONS as string[]).includes(dir)) {
          // A section folder: take the visitor there on the page.
          if (dir === "contact") s.contactDir.forEach((l, i) => say(l, i === 0 ? "ok" : "out"));
          else say(s.cdSection(dir), "ok");
          setTimeout(() => {
            closeTerminal();
            document.getElementById(dir)?.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
          }, 700);
        }
        break;
      }
      case "cat": {
        // Files are cv (home) and the projects; accept them from anywhere, with or without a path.
        const name = arg.replace(/^(\.\.\/|~\/|\.\/)+/, "").replace(/^projects\//, "");
        if (!arg) say(s.catUsage, "err");
        else if (name === "cv") s.cv.forEach((l) => say(l));
        else if ((PROJECT_IDS as string[]).includes(name)) s.projects[name as ProjectId].forEach((l) => say(l));
        else if (DIRS.includes(name)) say(`cat: ${name}: is a directory`, "err");
        else say(s.noSuchFile(arg), "err");
        break;
      }
      case "open": {
        if (!(arg in LINKS)) {
          say(s.openUsage, "err");
          break;
        }
        const target = arg as keyof typeof LINKS;
        say(s.opening(target), "ok");
        window.open(LINKS[target], "_blank", "noopener,noreferrer");
        break;
      }
      case "theme": {
        const next = resolvedTheme === "dark" ? "light" : "dark";
        setTheme(next);
        say(s.theme(next), "ok");
        break;
      }
      case "clear":
        setLines([]);
        return;
      case "sudo":
        if (arg === "hire lucas") {
          s.hire.forEach((l, i) => say(l, i === 0 ? "out" : "ok"));
          if (!reduce) setCelebrate(Date.now());
        } else say(s.sudo, "err");
        break;
      case "exit":
        closeTerminal();
        return;
      default:
        // Typing a folder's name on its own (the old `contact` command, say) means cd into it.
        if (DIRS.includes(cmd.toLowerCase())) say(`${s.notFound(cmd)} → cd ${cmd.toLowerCase()}`, "err");
        else say(s.notFound(cmd), "err");
    }
    setLines((prev) => [...prev, ...out]);
  };

  const complete = () => {
    const parts = input.trimStart().split(/\s+/);
    const showOptions = (opts: string[]) =>
      setLines((p) => [...p, { kind: "in", text: input, cwd }, { kind: "out", text: opts.join("  ") }]);
    if (parts.length === 1) {
      const match = COMMANDS.filter((c) => c.startsWith(parts[0].toLowerCase()));
      if (match.length === 1) setInput(match[0] + " ");
      else if (match.length > 1) showOptions(match);
      return;
    }
    const head = parts[0].toLowerCase();
    const pool =
      head === "cat"
        ? ["cv", ...PROJECT_IDS]
        : head === "open"
          ? Object.keys(LINKS)
          : head === "sudo"
            ? ["hire lucas"]
            : head === "cd" || head === "ls"
              ? cwd
                ? ["..", "~"]
                : DIRS
              : [];
    const last = parts.slice(1).join(" ").toLowerCase();
    const match = pool.filter((p) => p.startsWith(last));
    if (match.length === 1) setInput(`${head} ${match[0]}`);
    else if (match.length > 1) showOptions(match);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      run(input);
      if (input.trim()) setHistory((h) => [...h, input.trim()]);
      setHistIdx(null);
      setInput("");
    } else if (e.key === "Escape") {
      e.preventDefault();
      closeTerminal();
    } else if (e.key === "Tab") {
      e.preventDefault();
      complete();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!history.length) return;
      const idx = histIdx === null ? history.length - 1 : Math.max(0, histIdx - 1);
      setHistIdx(idx);
      setInput(history[idx]);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (histIdx === null) return;
      const idx = histIdx + 1;
      if (idx >= history.length) {
        setHistIdx(null);
        setInput("");
      } else {
        setHistIdx(idx);
        setInput(history[idx]);
      }
    } else if (e.key === "l" && e.ctrlKey) {
      e.preventDefault();
      setLines([]);
    }
  };

  const color = (k: Line["kind"]) =>
    k === "err" ? "text-red-400" : k === "ok" ? "text-emerald-400" : k === "in" ? "text-zinc-100" : "text-zinc-300";

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={openTerminal}
          aria-label={s.open}
          title={`${s.open} ( \` )`}
          className="fixed bottom-8 right-24 z-[70] hidden h-10 items-center rounded-full border border-border bg-card/90 px-3.5 font-mono text-xs font-semibold text-foreground shadow-lg backdrop-blur transition hover:border-brand/60 hover:text-brand sm:inline-flex"
        >
          {">_"}
        </button>
      )}

      {open && (
        <div
          className="fixed inset-0 z-[90] flex items-end justify-center bg-black/50 p-3 backdrop-blur-sm sm:items-center sm:p-6"
          onMouseDown={(e) => e.target === e.currentTarget && closeTerminal()}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={s.title}
            className="flex h-[min(70vh,520px)] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-zinc-700 bg-zinc-950 font-mono text-[13px] shadow-2xl"
            style={reduce ? undefined : { animation: "terminal-pop 180ms ease-out" }}
          >
            <style>{`@keyframes terminal-pop{from{opacity:0;transform:scale(.97)}to{opacity:1;transform:none}}`}</style>
            <div className="flex items-center gap-2 border-b border-zinc-800 bg-zinc-900 px-4 py-2.5">
              <button type="button" onClick={closeTerminal} aria-label={s.close} className="h-3 w-3 rounded-full bg-red-500/90 hover:bg-red-400" />
              <span className="h-3 w-3 rounded-full bg-yellow-500/90" aria-hidden />
              <span className="h-3 w-3 rounded-full bg-green-500/90" aria-hidden />
              <span className="ml-3 text-xs text-zinc-400">{s.title}{cwd ? `/${cwd}` : ""}</span>
              <span className="ml-auto text-[11px] text-zinc-500">esc</span>
            </div>

            <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-3" onClick={() => inputRef.current?.focus()}>
              {lines.map((l, i) => (
                <div key={i} className={`whitespace-pre-wrap break-words leading-relaxed ${color(l.kind)}`}>
                  {l.kind === "in" ? (
                    <>
                      <span className="text-emerald-400">lucas@portfolio</span>
                      <span className="text-zinc-500">:{l.cwd ? `~/${l.cwd}` : "~"}$ </span>
                      {l.text}
                    </>
                  ) : (
                    l.text
                  )}
                </div>
              ))}
              <div className="flex items-center leading-relaxed">
                <span className="text-emerald-400">lucas@portfolio</span>
                <span className="text-zinc-500">:{cwd ? `~/${cwd}` : "~"}$&nbsp;</span>
                <input
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={onKeyDown}
                  aria-label="command"
                  autoComplete="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  className="flex-1 bg-transparent text-zinc-100 caret-emerald-400 outline-none focus-visible:outline-none focus-visible:ring-0"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {celebrate > 0 && <Confetti key={celebrate} onDone={() => setCelebrate(0)} />}
    </>
  );
}

function Confetti({ onDone }: { onDone: () => void }) {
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
    const parts = Array.from({ length: 160 }, () => ({
      x: w / 2 + (Math.random() - 0.5) * 120,
      y: h * 0.6,
      vx: (Math.random() - 0.5) * 18,
      vy: -8 - Math.random() * 12,
      r: 3 + Math.random() * 4,
      rot: Math.random() * 6,
      vr: (Math.random() - 0.5) * 0.3,
      c: colors[(Math.random() * colors.length) | 0],
    }));
    const duration = 2600;
    const start = performance.now();
    let raf = 0;
    const frame = (now: number) => {
      const t = now - start;
      ctx.clearRect(0, 0, w, h);
      for (const p of parts) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.35;
        p.rot += p.vr;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = Math.max(0, 1 - t / duration);
        ctx.fillStyle = p.c;
        ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r);
        ctx.restore();
      }
      if (t < duration) raf = requestAnimationFrame(frame);
      else onDone();
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [onDone]);

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-[95] h-full w-full" />;
}
