"use client";

import { useRef } from "react";
import { useInView } from "@/hooks/use-in-view";
import { ArrowUpRight, Download } from "lucide-react";
import { ResumeDialog } from "@/components/resume-dialog";
import { Locale } from "@/i18n/config";
import { getTranslations } from "@/i18n";
import enTranslations from "@/i18n/translations/en.json";
import ptTranslations from "@/i18n/translations/pt.json";
import frTranslations from "@/i18n/translations/fr.json";

/** The PDF lives in /public so it is served as-is and opens in the browser's own viewer. */
const RESUME_URL = "/Lucas-Matias-Neto-Anjo-CV.pdf";

const translations = {
  en: enTranslations,
  pt: ptTranslations,
  fr: frTranslations,
};

export function Experience({ locale }: { locale: Locale }) {
  const { t } = getTranslations(locale);
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { threshold: 0.05 });

  // Fall back to English if `locale` isn't one of the bundled translations
  // (can happen during dev hot-reload or with unexpected URL params).
  const localeData = translations[locale] ?? translations.en;
  const experiences = (localeData.experience?.items ?? []) as Array<{
    period: string;
    role: string;
    company: string;
    url?: string;
    description: string;
    technologies: string[];
  }>;

  return (
    <section id="experience" className="py-32 px-6">
      <div
        ref={ref}
        className={`mx-auto max-w-4xl transition duration-700 ease-out ${
          isInView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-10"
        }`}
      >
        <h2 className="mb-12 text-2xl font-semibold tracking-tight text-foreground sm:text-4xl text-balance">
          {t("experience.title")}
        </h2>

        <div className="relative">
          {/* Timeline line */}
          <div className="absolute left-[7px] top-2 bottom-2 w-px bg-border sm:left-[152px]" />

          <div className="space-y-2">
            {experiences.map((exp, idx) => {
              const rowClass = `group relative flex flex-col gap-3 rounded-xl p-4 transition duration-500 hover:bg-card/70 hover:backdrop-blur sm:flex-row sm:gap-6 ${
                isInView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
              }`;
              // Roles without a public company site are plain rows, not links.
              const Wrapper = exp.url ? "a" : "div";
              const linkProps = exp.url
                ? { href: exp.url, target: "_blank", rel: "noopener noreferrer" }
                : {};

              return (
                <Wrapper
                  key={idx}
                  {...linkProps}
                  className={rowClass}
                  style={{ transitionDelay: `${idx * 100}ms` }}
                >
                  {/* Timeline dot */}
                  <div className="absolute left-[4px] top-6 h-[7px] w-[7px] rounded-full border-2 border-brand/60 bg-background sm:left-[149px]" />

                  <div className="shrink-0 pl-20 pt-0.5 text-[11px] font-medium tracking-wide text-muted-foreground whitespace-nowrap sm:w-36 sm:pl-0 sm:text-right sm:pr-6">
                    {exp.period}
                  </div>
                  <div className="flex-1 pl-6 sm:pl-6">
                    <h3 className="flex items-center flex-wrap gap-1.5 text-sm font-semibold text-foreground">
                      {exp.role}
                      <span className="font-normal text-muted-foreground">
                        {t("experience.at")}{" "}
                      </span>
                      <span className="text-muted-foreground">{exp.company}</span>
                      {exp.url && (
                        <ArrowUpRight
                          size={13}
                          aria-hidden="true"
                          className="opacity-0 transition duration-300 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 text-muted-foreground"
                        />
                      )}
                    </h3>
                    <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
                      {exp.description}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {exp.technologies.map((tech) => (
                        <span
                          key={tech}
                          className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>
                </Wrapper>
              );
            })}
          </div>
        </div>

        {/* Resume link */}
        <div
          className={`mt-10 transition duration-500 ${
            isInView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
          }`}
          style={{ transitionDelay: "500ms" }}
        >
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <ResumeDialog
              url={RESUME_URL}
              labels={{
                view: t("experience.viewResume"),
                download: t("experience.downloadResume"),
                openInNewTab: t("experience.openResumeInNewTab"),
                fallback: t("experience.resumeFallback"),
              }}
            />
            <a
              href={RESUME_URL}
              download
              className="group inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              <Download size={14} aria-hidden="true" />
              {t("experience.downloadResume")}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
