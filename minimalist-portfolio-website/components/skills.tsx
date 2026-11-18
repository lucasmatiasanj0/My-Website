"use client";

import { useRef } from "react";
import { useInView } from "@/hooks/use-in-view";
import { Locale } from "@/i18n/config";
import { getTranslations } from "@/i18n";

export function Skills({ locale }: { locale: Locale }) {
  const { t } = getTranslations(locale);

  const skillCategories = [
    {
      title: t("skills.categories.languages"),
      skills: ["Python", "TypeScript", "JavaScript", "SQL", "Java", "C/C++", "Solidity"],
    },
    {
      title: t("skills.categories.backend"),
      skills: [
        "PostgreSQL",
        "Redis",
        "Prisma",
        "Bun",
        "Node.js",
        "Elysia",
        "Hono",
        "Fastify",
        "Django REST Framework",
      ],
    },
    {
      title: t("skills.categories.frontend"),
      skills: ["React", "Next.js", "Vite"],
    },
    {
      title: t("skills.categories.tools"),
      skills: ["Google Cloud (Monitoring, Logging)", "Azure (AI Foundry)", "Docker", "Git"],
    },
    {
      title: t("skills.categories.ai"),
      skills: ["RAG", "text-to-SQL", "ChromaDB", "LangChain", "TensorFlow"],
    },
    {
      title: t("skills.categories.spoken"),
      skills: [
        t("skills.items.portuguese"),
        t("skills.items.english"),
        t("skills.items.french"),
      ],
    },
  ];
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { threshold: 0.1 });

  return (
    <section id="skills" className="py-32 px-6">
      <div
        ref={ref}
        className={`mx-auto max-w-4xl transition duration-700 ease-out ${
          isInView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-10"
        }`}
      >
        <h2 className="mb-12 text-2xl font-semibold tracking-tight text-foreground sm:text-4xl text-balance">
          {t("skills.title")}
        </h2>

        <div className="border-t border-border">
          {skillCategories.map((category, idx) => (
            <div
              key={category.title}
              className={`grid gap-3 border-b border-border py-6 transition duration-500 ease-out sm:grid-cols-[200px_1fr] sm:gap-8 ${
                isInView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
              }`}
              style={{ transitionDelay: `${idx * 100}ms` }}
            >
              <h3 className="text-sm font-semibold text-foreground">
                {category.title}
              </h3>
              <div className="flex flex-wrap gap-2">
                {category.skills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-full border border-border bg-card/60 px-3.5 py-1.5 backdrop-blur text-xs font-medium text-muted-foreground transition duration-200 hover:border-brand/50 hover:text-foreground hover:bg-muted hover:-translate-y-0.5 cursor-default"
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
