"use client";

import { useRef } from "react";
import { useInView } from "@/hooks/use-in-view";
import { Code2, Palette, Zap } from "lucide-react";
import { LinkedInParticles } from "@/components/linkedin-particles";
import { Locale } from "@/i18n/config";
import { getTranslations } from "@/i18n";

export function About({ locale }: { locale: Locale }) {
  const { t } = getTranslations(locale);

  const highlights = [
    {
      icon: Code2,
      title: t("about.highlights.cleanCode.title"),
      description: t("about.highlights.cleanCode.description"),
    },
    {
      icon: Palette,
      title: t("about.highlights.designDriven.title"),
      description: t("about.highlights.designDriven.description"),
    },
    {
      icon: Zap,
      title: t("about.highlights.performance.title"),
      description: t("about.highlights.performance.description"),
    },
  ];
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { threshold: 0.15 });

  return (
    <section id="about" className="relative py-32 px-6">
      <div
        ref={ref}
        className={`mx-auto max-w-7xl transition-all duration-700 ease-out ${
          isInView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-10"
        }`}
      >
        {/* Section label */}
        <div className="flex items-center gap-3 mb-10">
          <div className="h-px flex-1 max-w-[40px] bg-border" />
          <span className="text-xs font-medium tracking-[0.2em] uppercase text-muted-foreground">
            {t("about.title")}
          </span>
        </div>

        <div className="flex flex-col lg:flex-row gap-12 lg:gap-16 items-start">
          {/* LinkedIn Particles Image - Left side */}
          <div className="relative w-full lg:w-[500px] lg:flex-shrink-0">
            <div className="relative w-full aspect-square overflow-visible">
              <LinkedInParticles />
            </div>
          </div>

          {/* Content Section */}
          <div className="flex-1">
            <h2 className="text-2xl font-semibold leading-snug text-foreground sm:text-3xl text-balance">
              {t("about.heading")}
            </h2>

            <div className="mt-8 space-y-5">
              <p className="text-[15px] leading-relaxed text-muted-foreground">
                {t("about.description1")}
              </p>
              <p className="text-[15px] leading-relaxed text-muted-foreground">
                {t("about.description2")}
              </p>
            </div>

            {/* Highlight cards */}
            <div className="mt-14 grid grid-cols-1 gap-4 sm:grid-cols-3">
              {highlights.map((item, idx) => (
                <div
                  key={item.title}
                  className={`group rounded-xl border border-border bg-card p-5 transition-all duration-500 hover:border-muted-foreground/30 hover:bg-muted/50 ${
                    isInView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
                  }`}
                  style={{ transitionDelay: `${200 + idx * 100}ms` }}
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted text-foreground mb-3 transition-colors group-hover:bg-foreground group-hover:text-background">
                    <item.icon size={16} />
                  </div>
                  <h3 className="text-sm font-semibold text-foreground">{item.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
