import { Header } from "@/components/header";
import { Hero } from "@/components/hero";
import { About } from "@/components/about";
import { Skills } from "@/components/skills";
import { Projects } from "@/components/projects";
import { Experience } from "@/components/experience";
import { Contact } from "@/components/contact";
import { Footer } from "@/components/footer";
import { ChatWidget } from "@/components/chat-widget";
import { Locale } from "@/i18n/config";

export default async function Page({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}) {
  const { locale } = await params;

  return (
    <div className="noise-overlay">
      <Header locale={locale} />
      <main>
        <Hero locale={locale} />
        <About locale={locale} />
        <Skills locale={locale} />
        {/*
        <Projects locale={locale} />
        */}
        <Experience locale={locale} />
        <Contact locale={locale} />
      </main>
      <Footer locale={locale} />
      <ChatWidget locale={locale} />
    </div>
  );
}

