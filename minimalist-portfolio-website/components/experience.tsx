"use client";

import { useRef } from "react";
import { useInView } from "@/hooks/use-in-view";
import { ArrowUpRight } from "lucide-react";
import { Locale } from "@/i18n/config";
import { getTranslations } from "@/i18n";
import enTranslations from "@/i18n/translations/en.json";
import ptTranslations from "@/i18n/translations/pt.json";
import frTranslations from "@/i18n/translations/fr.json";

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
    url: string;
    companies?: Array<{ name: string; url: string }>;
    description: string;
    technologies: string[];
  }>;

  return (
    <section id="experience" className="py-32 px-6">
      <div
        ref={ref}
        className={`mx-auto max-w-3xl transition-all duration-700 ease-out ${
          isInView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-10"
        }`}
      >
        {/* Section label */}
        <div className="flex items-center gap-3 mb-10">
          <div className="h-px flex-1 max-w-[40px] bg-border" />
          <span className="text-xs font-medium tracking-[0.2em] uppercase text-muted-foreground">
            {t("experience.title")}
          </span>
        </div>

        <div className="relative">
          {/* Timeline line */}
          <div className="absolute left-[7px] top-2 bottom-2 w-px bg-border sm:left-[152px]" />

          <div className="space-y-2">
            {experiences.map((exp, idx) => {
              const hasMultipleCompanies = exp.companies && exp.companies.length > 0;
              const Wrapper = hasMultipleCompanies ? 'div' : 'a';
              const wrapperProps = hasMultipleCompanies 
                ? { className: `group relative flex flex-col gap-3 rounded-xl p-4 transition-all duration-500 hover:bg-card sm:flex-row sm:gap-6 ${isInView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"}` }
                : { 
                    href: exp.url,
                    className: `group relative flex flex-col gap-3 rounded-xl p-4 transition-all duration-500 hover:bg-card sm:flex-row sm:gap-6 ${isInView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"}` 
                  };

              return (
                <Wrapper
                  key={idx}
                  {...wrapperProps}
                  style={{ transitionDelay: `${idx * 100}ms` }}
                >
                  {/* Timeline dot */}
                  <div className="absolute left-[4px] top-6 h-[7px] w-[7px] rounded-full border-2 border-muted-foreground/40 bg-background sm:left-[149px]" />

                  <div className="shrink-0 pl-20 pt-0.5 text-[11px] font-medium tracking-wide text-muted-foreground whitespace-nowrap sm:w-36 sm:pl-0 sm:text-right sm:pr-6">
                    {exp.period}
                  </div>
                  <div className="flex-1 pl-6 sm:pl-6">
                    <h3 className="flex items-center flex-wrap gap-1.5 text-sm font-semibold text-foreground">
                      {exp.role}
                      <span className="font-normal text-muted-foreground">
                        {t("experience.at")}{" "}
                      </span>
                      {hasMultipleCompanies ? (
                        <span className="flex items-center gap-1.5 flex-wrap">
                          {exp.companies!.map((company, companyIdx) => (
                            <span key={companyIdx} className="flex items-center gap-1">
                              <a
                                href={company.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-muted-foreground hover:text-foreground transition-colors inline-flex items-center gap-1"
                                onClick={(e) => e.stopPropagation()}
                              >
                                {company.name}
                                <ArrowUpRight
                                  size={11}
                                  className="opacity-70 group-hover:opacity-100 transition-opacity"
                                />
                              </a>
                              {companyIdx < exp.companies!.length - 1 && (
                                <span className="text-muted-foreground/50">,</span>
                              )}
                            </span>
                          ))}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">{exp.company}</span>
                      )}
                      {!hasMultipleCompanies && (
                        <ArrowUpRight
                          size={13}
                          className="opacity-0 transition-all duration-300 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 text-muted-foreground"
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
          className={`mt-10 transition-all duration-500 ${
            isInView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
          }`}
          style={{ transitionDelay: "500ms" }}
        >
          <a
            href="#"
            className="group inline-flex items-center gap-2 text-sm font-medium text-foreground transition-colors hover:text-muted-foreground"
          >
            {t("experience.viewResume")}
            <ArrowUpRight
              size={14}
              className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            />
          </a>
        </div>
      </div>
    </section>
  );
}
