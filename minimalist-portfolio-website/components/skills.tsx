"use client";

import { useRef } from "react";
import { useInView } from "@/hooks/use-in-view";
import { Locale } from "@/i18n/config";
import { getTranslations } from "@/i18n";

export function Skills({ locale }: { locale: Locale }) {
  const { t } = getTranslations(locale);

  const skillCategories = [
    {
      title: t("skills.categories.frontend"),
      skills: ["React", "JavaScript", "HTML", "CSS", "Dart"],
    },
    {
      title: t("skills.categories.backend"),
      skills: ["Python", "Java", "C/C++", "Django", "SQL"],
    },
    {
      title: t("skills.categories.tools"),
      skills: ["Docker"],
    },
    {
      title: t("skills.categories.other"),
      skills: [
        "Solidity",
        "Blockchain",
        "Team Management",
        "Enterprise Architecture",
        "Portuguese (Native)",
        "English (Advanced)",
        "French (Advanced)",
      ],
    },
  ];
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { threshold: 0.1 });

  return (
    <section id="skills" className="py-32 px-6">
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
            {t("skills.title")}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2">
          {skillCategories.map((category, idx) => (
            <div
              key={category.title}
              className={`transition-all duration-500 ease-out ${
                isInView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
              }`}
              style={{ transitionDelay: `${idx * 100}ms` }}
            >
              <h3 className="mb-3 text-[13px] font-semibold tracking-wide text-foreground">
                {category.title}
              </h3>
              <div className="flex flex-wrap gap-2">
                {category.skills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground transition-all duration-200 hover:border-muted-foreground/40 hover:text-foreground hover:bg-muted cursor-default"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
