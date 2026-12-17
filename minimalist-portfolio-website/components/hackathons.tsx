"use client";

import { motion, useReducedMotion } from "motion/react";
import { Locale } from "@/i18n/config";
import { getTranslations } from "@/i18n";

const EASE = [0.16, 1, 0.3, 1] as const;

export function Hackathons({ locale }: { locale: Locale }) {
  const { t } = getTranslations(locale);
  const reduce = useReducedMotion();

  const rise = (delay: number) => ({
    initial: reduce ? false : { opacity: 0, y: 24 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.25 },
    transition: { duration: 0.7, delay, ease: EASE },
  });

  return (
    <section id="hackathons" className="px-6 py-32">
      <div className="mx-auto max-w-4xl">
        <h2 className="mb-12 text-balance text-2xl font-semibold tracking-tight text-foreground sm:text-4xl">
          {t("hackathons.title")}
        </h2>

        <div className="grid gap-4 md:grid-cols-[1.15fr_1fr]">
          {/* Wormhole Miami: two awards, the featured result */}
          <motion.article
            {...rise(0)}
            className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-brand/30 via-card to-card dark:from-brand/15 p-7 md:p-9"
          >
            <p className="text-sm text-muted-foreground">
              {t("hackathons.wormhole.event")}{" "}
              <span className="text-muted-foreground/80">{t("hackathons.wormhole.year")}</span>
            </p>
            <div className="mt-16 md:mt-24">
              <p data-egg="trophy" className="cursor-pointer select-none text-7xl font-semibold leading-none tracking-tighter text-brand sm:text-8xl">
                {t("hackathons.wormhole.rank")}
              </p>
              <p className="mt-4 text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                {t("hackathons.wormhole.award")}
              </p>
              <p className="mt-6 inline-flex rounded-full border border-brand/60 px-4 py-1.5 dark:border-brand/40 text-sm font-medium text-foreground">
                {t("hackathons.wormhole.extra")}
              </p>
            </div>
          </motion.article>

          {/* Shift APPens */}
          <motion.article
            {...rise(0.08)}
            className="flex flex-col justify-between rounded-2xl border border-border bg-card p-7 md:p-9"
          >
            <p className="text-sm text-muted-foreground">
              {t("hackathons.shift.event")}{" "}
              <span className="text-muted-foreground/80">{t("hackathons.shift.year")}</span>
            </p>
            <p className="mt-16 flex items-baseline gap-3 md:mt-24">
              <span className="text-7xl font-semibold leading-none tracking-tighter text-foreground sm:text-8xl">
                {t("hackathons.shift.rank")}
              </span>
              <span className="text-xl text-muted-foreground">{t("hackathons.shift.award")}</span>
            </p>
          </motion.article>
        </div>
      </div>
    </section>
  );
}
