"use client";

import { useState, useEffect, type MouseEvent } from "react";
import { useTheme } from "next-themes";
import { Menu, X, Sun, Moon, Globe } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { Locale, locales, localeNames } from "@/i18n/config";
import { getTranslations } from "@/i18n";

/** Section `id`s for nav + scroll spy (keep aligned with `navLinks` hrefs). */
const NAV_SECTION_IDS = ["about", "skills", "experience", "hackathons", "contact"] as const;

export function Header({ locale }: { locale: Locale }) {
  const { t } = getTranslations(locale);
  const router = useRouter();
  const pathname = usePathname();
  const [isLanguageMenuOpen, setIsLanguageMenuOpen] = useState(false);

  const navLinks = [
    { label: t("nav.about"), href: "#about" },
    { label: t("nav.skills"), href: "#skills" },
    /*
    { label: t("nav.projects"), href: "#projects" },
     */
    { label: t("nav.experience"), href: "#experience" },
    { label: t("nav.prizes"), href: "#hackathons" },
    { label: t("nav.contact"), href: "#contact" },
  ];

  const switchLanguage = (newLocale: Locale) => {
    // Replace the locale in the pathname
    const pathWithoutLocale = pathname.replace(`/${locale}`, '') || '/';
    const newPath = pathWithoutLocale === '/' ? `/${newLocale}` : `/${newLocale}${pathWithoutLocale}`;
    router.push(newPath);
    setIsLanguageMenuOpen(false);
  };
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [activeSection, setActiveSection] = useState("");
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
      // Back at the very top no section is active (the menu kept the last one).
      if (window.scrollY < 50) setActiveSection("");
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollToSection = (href: string) => {
    const id = href.replace(/^#/, "");
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    setActiveSection(href);
    window.history.replaceState(null, "", `${pathname}${href}`);
  };

  const handleNavClick = (e: MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    scrollToSection(href);
    setIsMobileMenuOpen(false);
  };

  // Track active section (while scrolling); click handler sets active immediately
  useEffect(() => {
    const sections = NAV_SECTION_IDS.map((id) => document.getElementById(id)).filter(
      (el): el is HTMLElement => el != null
    );

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        const top = visible[0];
        if (top?.target.id) {
          setActiveSection(`#${top.target.id}`);
        }
      },
      { threshold: [0.08, 0.15, 0.25, 0.4], rootMargin: "-80px 0px -45% 0px" }
    );
    for (const section of sections) {
      observer.observe(section);
    }
    return () => observer.disconnect();
  }, []);

  // Deep link / refresh with hash (e.g. /en#experience)
  useEffect(() => {
    const hash = window.location.hash;
    if (!hash) return;
    const id = hash.replace(/^#/, "");
    requestAnimationFrame(() => {
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
        setActiveSection(hash.startsWith("#") ? hash : `#${hash}`);
      }
    });
  }, [pathname]);

  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isMobileMenuOpen]);

  const toggleTheme = () => {
    // Let every colour ease between themes instead of snapping.
    const root = document.documentElement;
    root.classList.add("theme-changing");
    window.setTimeout(() => root.classList.remove("theme-changing"), 900);
    setTheme(theme === "dark" ? "light" : "dark");
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 flex justify-center px-4 pt-4 pointer-events-none">
      <nav
        className={`pointer-events-auto flex items-center gap-1 rounded-full border px-2 py-2 transition duration-200 ${
          isScrolled
            ? "border-border bg-background/70 shadow-lg shadow-background/5 backdrop-blur-xl"
            : "border-transparent bg-transparent"
        }`}
      >
        {/* Logo */}
        <a
          href="#"
          className="flex h-8 w-8 items-center justify-center rounded-full bg-foreground text-background text-xs font-bold transition hover:scale-105 hover:bg-zinc-100 hover:text-zinc-950 dark:hover:bg-zinc-100 dark:hover:text-zinc-950"
        >
          LA
        </a>

        {/* Desktop nav links */}
        <div className="hidden items-center md:flex">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={(e) => handleNavClick(e, link.href)}
              className={`relative rounded-full px-3.5 py-1.5 text-[13px] font-medium transition duration-150 ${
                activeSection === link.href
                  ? "text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {activeSection === link.href && (
                <span className="absolute inset-0 rounded-full bg-muted" />
              )}
              <span className="relative">{link.label}</span>
            </a>
          ))}
        </div>

        {/* Separator */}
        <div className="mx-1 hidden h-4 w-px bg-border md:block" />

        {/* Language switcher */}
        <div className="relative hidden md:block">
          <button
            onClick={() => setIsLanguageMenuOpen(!isLanguageMenuOpen)}
            className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground hover:bg-muted"
            aria-label={t("common.switchLanguage")}
          >
            <Globe size={15} aria-hidden="true" />
          </button>
          {isLanguageMenuOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setIsLanguageMenuOpen(false)}
              />
              <div className="absolute right-0 top-10 z-50 min-w-[140px] rounded-lg border border-border bg-background shadow-lg">
                {locales.map((loc) => (
                  <button
                    key={loc}
                    onClick={() => switchLanguage(loc)}
                    className={`w-full px-4 py-2 text-left text-sm transition-colors first:rounded-t-lg last:rounded-b-lg ${
                      locale === loc
                        ? "bg-muted text-foreground"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    }`}
                  >
                    {localeNames[loc]}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Separator */}
        <div className="mx-1 hidden h-4 w-px bg-border md:block" />

        {/* Theme toggle */}
        {mounted && (
          <button
            onClick={toggleTheme}
            className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground hover:bg-muted"
            aria-label={theme === "dark" ? t("common.switchToLight") : t("common.switchToDark")}
          >
            {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
          </button>
        )}

        {/* Mobile hamburger */}
        <button
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground hover:bg-muted md:hidden"
            aria-label={isMobileMenuOpen ? t("common.closeMenu") : t("common.openMenu")}
        >
          {isMobileMenuOpen ? <X size={16} /> : <Menu size={16} />}
        </button>
      </nav>

      {/* Mobile overlay */}
      <div
        className={`fixed inset-0 top-0 z-[-1] bg-background/95 backdrop-blur-xl transition duration-200 md:hidden ${
          isMobileMenuOpen
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        }`}
      >
        <div className="flex h-full flex-col items-center justify-center gap-6">
          {navLinks.map((link, idx) => (
            <a
              key={link.href}
              href={link.href}
              onClick={(e) => handleNavClick(e, link.href)}
              className="text-2xl font-medium text-foreground transition duration-150 hover:text-muted-foreground"
              style={{
                transitionDelay: isMobileMenuOpen ? `${idx * 50}ms` : "0ms",
                opacity: isMobileMenuOpen ? 1 : 0,
                transform: isMobileMenuOpen
                  ? "translateY(0)"
                  : "translateY(10px)",
              }}
            >
              {link.label}
            </a>
          ))}
          {/* Mobile language switcher */}
          <div className="mt-4 flex gap-3">
            {locales.map((loc) => (
              <button
                key={loc}
                onClick={() => {
                  switchLanguage(loc);
                  setIsMobileMenuOpen(false);
                }}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  locale === loc
                    ? "bg-foreground text-background"
                    : "bg-muted text-muted-foreground hover:bg-muted/80"
                }`}
              >
                {localeNames[loc]}
              </button>
            ))}
          </div>
        </div>
      </div>
    </header>
  );
}
