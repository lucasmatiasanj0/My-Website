"use client";

import { ArrowDown, Linkedin, Mail } from "lucide-react";
import { Locale } from "@/i18n/config";
import { getTranslations } from "@/i18n";

export function Hero({ locale }: { locale: Locale }) {
  const { t } = getTranslations(locale);
  return (
    <section className="relative flex min-h-screen flex-col items-center justify-center px-6 dot-pattern">
      {/* Top fade */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-background to-transparent" />
      {/* Bottom fade */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-background to-transparent" />

      <div className="relative mx-auto max-w-2xl text-center">
        {/* 
        Status badge 
        <div className="mb-8 inline-flex animate-fade-in items-center gap-2 rounded-full border border-border bg-card px-4 py-1.5">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
          
          <span className="text-xs font-medium text-muted-foreground">
            Available for work
          </span>
          
        </div>
        */}
        <h1 className="animate-fade-in-up text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl text-balance leading-[1.1]">
          {t("hero.greeting")}
          <br />
          <span className="text-muted-foreground">{t("hero.tagline")}</span>
        </h1>

        <p className="mx-auto mt-6 max-w-md animate-fade-in-up text-base leading-relaxed text-muted-foreground [animation-delay:150ms] opacity-0">
          {t("hero.description")}
        </p>

        <div className="mt-8 flex items-center justify-center gap-3 animate-fade-in-up [animation-delay:300ms] opacity-0">
          <a
            href="#projects"
            className="inline-flex items-center gap-2 rounded-full bg-foreground px-5 py-2.5 text-sm font-medium text-background transition-all hover:scale-[1.02] hover:bg-zinc-100 hover:text-zinc-950 active:scale-[0.98] dark:hover:bg-zinc-100 dark:hover:text-zinc-950"
          >
            {t("hero.viewProjects")}
          </a>
          <a
            href="#contact"
            className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-5 py-2.5 text-sm font-medium text-foreground transition-all hover:scale-[1.02] hover:bg-zinc-200/90 hover:text-zinc-950 active:scale-[0.98] dark:hover:bg-zinc-200/90 dark:hover:text-zinc-950"
          >
            {t("hero.contactMe")}
          </a>
        </div>

        {/* Social links */}
        <div className="mt-10 flex items-center justify-center gap-3 animate-fade-in [animation-delay:500ms] opacity-0">
          {[
            { icon: Linkedin, href: "https://linkedin.com", label: "LinkedIn" },
            { icon: Mail, href: "mailto:lucasmatiasneto@gmail.com", label: "Email" },
          ].map((social) => (
            <a
              key={social.label}
              href={social.href}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-all hover:text-foreground hover:bg-muted"
              aria-label={social.label}
            >
              <social.icon size={16} />
            </a>
          ))}
        </div>
      </div>

      {/* Scroll indicator */}
      <a
        href="#about"
        className="absolute bottom-8 animate-fade-in text-muted-foreground transition-colors hover:text-foreground [animation-delay:700ms] opacity-0"
        aria-label="Scroll to about section"
      >
        <div className="flex flex-col items-center gap-2">
          <span className="text-[10px] font-medium tracking-widest uppercase">
            {t("hero.scroll")}
          </span>
          <ArrowDown size={14} className="animate-bounce" />
        </div>
      </a>
    </section>
  );
}
