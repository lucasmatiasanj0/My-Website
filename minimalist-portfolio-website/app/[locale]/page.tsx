import { Header } from "@/components/header";
import { HeroStory } from "@/components/hero-story";
import { Skills } from "@/components/skills";
import { Projects } from "@/components/projects";
import { Experience } from "@/components/experience";
import { Hackathons } from "@/components/hackathons";
import { Contact } from "@/components/contact";
import { BugChallenges } from "@/components/bug-challenges";
import { Footer } from "@/components/footer";
import { ScrollProgress } from "@/components/scroll-progress";
import { getTranslations } from "@/i18n";
import { Locale } from "@/i18n/config";

export default async function Page({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}) {
  const { locale } = await params;
  const { t } = getTranslations(locale);

  return (
    <div className="noise-overlay">
      <a
        href="#main"
        className="fixed left-4 top-4 z-[70] -translate-y-20 rounded-full bg-foreground px-4 py-2 text-sm font-medium text-background transition focus-visible:translate-y-0"
      >
        {t("common.skipToContent")}
      </a>
      <ScrollProgress />
      <Header locale={locale} />
      <main id="main">
        <HeroStory locale={locale} />
        <Skills locale={locale} />
        {/*
        <Projects locale={locale} />
        */}
        <Experience locale={locale} />
        <Hackathons locale={locale} />
        <BugChallenges locale={locale} />
        <Contact locale={locale} />
      </main>
      <Footer locale={locale} />
    </div>
  );
}

