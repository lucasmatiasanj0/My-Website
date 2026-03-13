"use client";

import { useState, useEffect } from "react";
import { useTheme } from "next-themes";
import { Menu, X, Sun, Moon, Globe } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { Locale, locales, localeNames } from "@/i18n/config";
import { getTranslations } from "@/i18n";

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
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Track active section
  useEffect(() => {
    const sections = navLinks.map((link) =>
      document.querySelector(link.href)
    );
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(`#${entry.target.id}`);
          }
        }
      },
      { threshold: 0.3, rootMargin: "-80px 0px -40% 0px" }
    );
    for (const section of sections) {
      if (section) observer.observe(section);
    }
    return () => observer.disconnect();
  }, []);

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
    setTheme(theme === "dark" ? "light" : "dark");
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 flex justify-center px-4 pt-4 pointer-events-none">
      <nav
        className={`pointer-events-auto flex items-center gap-1 rounded-full border px-2 py-2 transition-all duration-500 ${
          isScrolled
            ? "border-border bg-background/70 shadow-lg shadow-background/5 backdrop-blur-xl"
            : "border-transparent bg-transparent"
        }`}
      >
        {/* Logo */}
        <a
          href="#"
          className="flex h-8 w-8 items-center justify-center rounded-full bg-foreground text-background text-xs font-bold transition-transform hover:scale-105"
        >
          LA
        </a>

        {/* Desktop nav links */}
        <div className="hidden items-center md:flex">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className={`relative rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-all duration-300 ${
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
            aria-label="Switch language"
          >
            <Globe size={15} />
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
        className={`fixed inset-0 top-0 z-[-1] bg-background/95 backdrop-blur-xl transition-all duration-500 md:hidden ${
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
              onClick={() => setIsMobileMenuOpen(false)}
              className="text-2xl font-medium text-foreground transition-all duration-300 hover:text-muted-foreground"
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
