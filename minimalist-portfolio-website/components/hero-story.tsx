"use client";

import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from "motion/react";
import { Code2, Palette, Zap } from "lucide-react";
import { ParticleStage } from "@/components/particle-stage";
import { clamp, easeInOut } from "@/lib/math";
import { Locale } from "@/i18n/config";
import { getTranslations } from "@/i18n";

const EASE = [0.16, 1, 0.3, 1] as const;
const LEAD_SCALE = 1.5;
/** Scroll progress at which the lead word has reached the centre. */
const LEAD_ARRIVES = 0.12;

/** A word of the headline that dissolves (fade + blur) over its own scroll range. */
function FadeWord({
  progress,
  start,
  end,
  children,
}: {
  progress: MotionValue<number>;
  start: number;
  end: number;
  children: React.ReactNode;
}) {
  const opacity = useTransform(progress, [start, end], [1, 0]);
  const filter = useTransform(opacity, (o) => `blur(${(1 - o) * 8}px)`);
  return (
    <motion.span style={{ opacity, filter }} className="inline-block">
      {children}
    </motion.span>
  );
}

/**
 * Opening scroll story. The hero is a sticky stage inside a tall wrapper.
 * Scrolling dissolves the headline word by word until only "Lucas" is left,
 * which glides to the centre and turns into dots that spell the essence title,
 * which then regroup into the portrait.
 * Scroll progress is read with Motion's useScroll, never a raw scroll listener.
 */
export function HeroStory({ locale }: { locale: Locale }) {
  const { t } = getTranslations(locale);
  const reduce = useReducedMotion();
  const wrapperRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const leadRef = useRef<HTMLSpanElement>(null);
  const [leadSize, setLeadSize] = useState(0);

  const { scrollYProgress } = useScroll({
    target: wrapperRef,
    offset: ["start start", "end end"],
  });

  // Greet by the visitor's local time. The server (and first paint) uses the neutral
  // greeting so hydration matches; the time-based one swaps in right after mount.
  const [period, setPeriod] = useState<"Morning" | "Afternoon" | "Evening" | null>(null);
  useEffect(() => {
    const h = new Date().getHours();
    setPeriod(h >= 5 && h < 12 ? "Morning" : h >= 12 && h < 18 ? "Afternoon" : "Evening");
  }, []);
  const greeting = t(period ? `hero.greeting${period}` : "hero.greeting");
  const words = useMemo(() => greeting.split(" "), [greeting]);
  const leadIdx = Math.max(0, words.findIndex((w) => w.startsWith("Lucas")));
  const leadText = words[leadIdx].replace(/[^\p{L}]/gu, "");

  // Where the lead word has to travel to reach the centre of the stage.
  const dx = useMotionValue(0);
  const dy = useMotionValue(0);
  const leadX = useTransform([scrollYProgress, dx], ([p, d]: number[]) => d * easeInOut(clamp(p / LEAD_ARRIVES)));
  const leadY = useTransform([scrollYProgress, dy], ([p, d]: number[]) => d * easeInOut(clamp(p / LEAD_ARRIVES)));
  const leadScale = useTransform(scrollYProgress, [0, LEAD_ARRIVES], [1, LEAD_SCALE]);
  const leadOpacity = useTransform(scrollYProgress, [LEAD_ARRIVES - 0.01, LEAD_ARRIVES + 0.03], [1, 0]);
  const dotsReveal = useTransform(scrollYProgress, [LEAD_ARRIVES - 0.02, LEAD_ARRIVES + 0.02], [0, 1]);

  const morph = useTransform(scrollYProgress, [0.15, 0.45], [0, 1], { clamp: true });
  const photoMorph = useTransform(scrollYProgress, [0.68, 0.95], [0, 1], { clamp: true });
  const copyOpacity = useTransform(scrollYProgress, [0, 0.05], [1, 0]);
  const copyEvents = useTransform(copyOpacity, (o) => (o < 0.2 ? "none" : "auto"));
  const essenceOpacity = useTransform(scrollYProgress, [0.43, 0.52, 0.6, 0.67], [0, 1, 1, 0]);
  const essenceY = useTransform(scrollYProgress, [0.43, 0.52], [32, 0]);
  const aboutOpacity = useTransform(scrollYProgress, [0.86, 0.95], [0, 1]);
  const aboutY = useTransform(scrollYProgress, [0.86, 0.95], [24, 0]);
  const aboutEvents = useTransform(aboutOpacity, (o) => (o > 0.5 ? "auto" : "none"));
  const essenceEvents = useTransform(essenceOpacity, (o) => (o > 0.5 ? "auto" : "none"));

  useEffect(() => {
    const stage = stageRef.current;
    const el = leadRef.current;
    if (!stage || !el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      const s = stage.getBoundingClientRect();
      if (!s.width) return;
      // Undo the current transform to get the word's resting centre.
      const restX = r.left - s.left + r.width / 2 - leadX.get();
      const restY = r.top - s.top + r.height / 2 - leadY.get();
      const compact = s.width < 640;
      dx.set(s.width / 2 - restX);
      dy.set(s.height * (compact ? 0.26 : 0.28) - restY);
      setLeadSize(parseFloat(getComputedStyle(el).fontSize) * LEAD_SCALE);
    };
    measure();
    document.fonts.ready.then(measure).catch(() => {});
    const ro = new ResizeObserver(measure);
    ro.observe(stage);
    return () => ro.disconnect();
  }, [dx, dy, leadX, leadY, greeting]);

  const lead = useMemo(() => (leadSize ? { text: leadText, size: leadSize } : null), [leadText, leadSize]);

  const fadeIn = (delay: number) => ({
    initial: reduce ? false : { opacity: 0 },
    animate: { opacity: 1 },
    transition: { duration: 0.7, delay, ease: EASE },
  });

  const highlights = [
    { icon: Code2, key: "cleanCode" },
    { icon: Palette, key: "designDriven" },
    { icon: Zap, key: "performance" },
  ].map(({ icon, key }) => ({
    icon,
    title: t(`about.highlights.${key}.title` as never),
    description: t(`about.highlights.${key}.description` as never),
  }));

  const pillars = [0, 1, 2].map((i) => ({
    title: t(`essence.pillars.${i}.title` as never),
    description: t(`essence.pillars.${i}.description` as never),
  }));

  return (
    <section ref={wrapperRef} className="relative h-[460svh]">
      <div ref={stageRef} className="sticky top-0 h-[100svh] overflow-hidden">
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <div className="green-blur -left-24 top-[8%] h-[360px] w-[360px] sm:h-[480px] sm:w-[480px]" />
          <div className="green-blur -right-20 bottom-[6%] h-[320px] w-[320px] [animation-delay:-8s] sm:h-[440px] sm:w-[440px]" />
          <div className="green-blur left-[40%] top-[30%] h-[240px] w-[240px] opacity-60 [animation-delay:-14s]" />
        </div>
        <div
          className="dot-pattern pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_80%_40%,black,transparent_65%)]"
          aria-hidden="true"
        />

        <ParticleStage
          progress={morph}
          reveal={dotsReveal}
          photo={photoMorph}
          photoSrc="/profile-dots.png"
          lead={lead}
          text={t("essence.title")}
          referenceText={getTranslations("en").t("essence.title")}
        />

        {/* Step 1: intro. Words dissolve, "Lucas" travels to the centre. */}
        <div className="relative mx-auto flex h-full max-w-7xl flex-col justify-center px-6 pb-8 pt-24">
          <div className="max-w-3xl">
            <motion.h1
              {...fadeIn(0)}
              className="text-balance text-4xl font-semibold leading-[1.05] tracking-tight text-foreground sm:text-6xl"
            >
              {words.map((word, i) => (
                <Fragment key={`${word}-${i}`}>
                  {i === leadIdx ? (
                    <motion.span
                      ref={leadRef}
                      style={{ x: leadX, y: leadY, scale: leadScale, opacity: leadOpacity }}
                      className="inline-block will-change-transform"
                    >
                      {word}
                    </motion.span>
                  ) : (
                    <FadeWord
                      progress={scrollYProgress}
                      start={0.005 + i * 0.008}
                      end={0.07 + i * 0.008}
                    >
                      {word}
                    </FadeWord>
                  )}
                  {i < words.length - 1 ? " " : null}
                </Fragment>
              ))}
            </motion.h1>

            <motion.div style={{ opacity: copyOpacity, pointerEvents: copyEvents }}>
              <motion.p
                {...fadeIn(0.12)}
                className="mt-5 max-w-[52ch] text-base leading-relaxed text-muted-foreground sm:text-lg"
              >
                <span className="font-medium text-brand">{t("hero.tagline")}</span>{" "}
                {t("hero.description")}
              </motion.p>

              <motion.div {...fadeIn(0.24)} className="mt-8 flex flex-wrap items-center gap-3">
                <a
                  href="#contact"
                  className="inline-flex items-center rounded-full bg-foreground px-6 py-3 text-sm font-medium text-background transition duration-200 hover:bg-foreground/85 active:scale-[0.98]"
                >
                  {t("hero.contactMe")}
                </a>
                <a
                  href="#experience"
                  className="inline-flex items-center rounded-full border border-foreground/25 px-6 py-3 text-sm font-medium text-foreground transition duration-200 hover:bg-foreground/10 active:scale-[0.98]"
                >
                  {t("nav.experience")}
                </a>
              </motion.div>
            </motion.div>
          </div>
        </div>

        {/* Step 2: essence */}
        <motion.div
          style={{ opacity: essenceOpacity, y: essenceY, pointerEvents: essenceEvents }}
          className="absolute inset-x-0 top-[40%] mx-auto flex max-w-4xl flex-col px-6"
        >
          <p className="mx-auto max-w-xl text-balance text-center text-base leading-relaxed text-muted-foreground sm:text-lg">
            {t("essence.subtitle")}
          </p>

          <dl className="mt-10 divide-y divide-border border-y border-border sm:mt-14">
            {pillars.map((pillar) => (
              <div
                key={pillar.title}
                className="grid gap-1 py-4 sm:grid-cols-[200px_1fr] sm:gap-8 sm:py-5"
              >
                <dt className="text-sm font-semibold text-foreground sm:text-base">
                  {pillar.title}
                </dt>
                <dd className="text-sm leading-relaxed text-muted-foreground">
                  {pillar.description}
                </dd>
              </div>
            ))}
          </dl>
        </motion.div>

        {/* Step 3: the portrait is drawn by the dots on the left, About sits beside it. */}
        <motion.div
          style={{ opacity: aboutOpacity, y: aboutY, pointerEvents: aboutEvents }}
          className="absolute inset-x-0 bottom-0 top-[52%] px-6 sm:inset-y-0 sm:left-[50%] sm:right-[max(1.5rem,calc((100vw-80rem)/2+1.5rem))] sm:top-0 sm:flex sm:flex-col sm:justify-center sm:px-0"
        >
          <h2 className="text-balance text-xl font-semibold leading-snug tracking-tight text-foreground sm:text-lg md:text-2xl lg:text-4xl">
            {t("about.heading")}
          </h2>

          <div className="mt-5 max-w-[60ch] space-y-4 sm:mt-4 md:mt-6 lg:mt-8">
            <p className="text-sm leading-relaxed text-muted-foreground lg:text-base">
              {t("about.description2")}
            </p>
          </div>

          <ul className="mt-8 hidden divide-y divide-border border-y border-border lg:block [@media(max-height:820px)]:hidden">
            {highlights.map((item) => (
              <li
                key={item.title}
                className="group grid items-start gap-2 py-4 sm:grid-cols-[180px_1fr] sm:gap-6"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-muted text-foreground transition-colors duration-200 group-hover:bg-brand group-hover:text-background">
                    <item.icon size={15} aria-hidden="true" />
                  </span>
                  <h3 className="text-sm font-semibold text-foreground">{item.title}</h3>
                </div>
                <p className="text-sm leading-relaxed text-muted-foreground">{item.description}</p>
              </li>
            ))}
          </ul>
        </motion.div>

        {/* Anchor for the "About" nav link: lands where portrait and text are both visible. */}
      </div>
      <div id="about" className="pointer-events-none absolute left-0 top-[72.8%] h-px w-full" aria-hidden="true" />
    </section>
  );
}
