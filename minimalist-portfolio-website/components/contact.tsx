"use client";

import React from "react";
import { useRef, useState } from "react";
import { useInView } from "@/hooks/use-in-view";
import { Linkedin, Mail, Send, ArrowUpRight } from "lucide-react";
import { Locale } from "@/i18n/config";
import { getTranslations } from "@/i18n";

const socialLinks = [
  { label: "LinkedIn", href: "https://linkedin.com", icon: Linkedin },
  { label: "Email", href: "mailto:lucasmatiasneto@gmail.com", icon: Mail },
];

export function Contact({ locale }: { locale: Locale }) {
  const { t } = getTranslations(locale);
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { threshold: 0.15 });
  const [formStatus, setFormStatus] = useState<
    "idle" | "sending" | "sent" | "error"
  >("idle");

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormStatus("sending");
    setTimeout(() => {
      setFormStatus("sent");
      setTimeout(() => setFormStatus("idle"), 3000);
    }, 1000);
  };

  return (
    <section id="contact" className="relative py-32 px-6">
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
            {t("contact.title")}
          </span>
        </div>

        <h2 className="text-2xl font-semibold text-foreground sm:text-3xl text-balance">
          {t("contact.heading")}
        </h2>
        <p className="mt-3 text-[15px] text-muted-foreground max-w-md">
          {t("contact.description")}
        </p>

        <div className="mt-12 grid grid-cols-1 gap-12 lg:grid-cols-5">
          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4 lg:col-span-3">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="name"
                  className="mb-1.5 block text-[11px] font-medium tracking-wide uppercase text-muted-foreground"
                >
                  {t("contact.form.name")}
                </label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  required
                  className="w-full rounded-lg border border-border bg-card px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/40 focus:border-muted-foreground focus:outline-none transition-colors"
                  placeholder={t("contact.form.namePlaceholder")}
                />
              </div>
              <div>
                <label
                  htmlFor="email"
                  className="mb-1.5 block text-[11px] font-medium tracking-wide uppercase text-muted-foreground"
                >
                  {t("contact.form.email")}
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  className="w-full rounded-lg border border-border bg-card px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/40 focus:border-muted-foreground focus:outline-none transition-colors"
                  placeholder={t("contact.form.emailPlaceholder")}
                />
              </div>
            </div>
            <div>
              <label
                htmlFor="message"
                className="mb-1.5 block text-[11px] font-medium tracking-wide uppercase text-muted-foreground"
              >
                {t("contact.form.message")}
              </label>
              <textarea
                id="message"
                name="message"
                required
                rows={5}
                className="w-full resize-none rounded-lg border border-border bg-card px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/40 focus:border-muted-foreground focus:outline-none transition-colors"
                placeholder={t("contact.form.messagePlaceholder")}
              />
            </div>
            <button
              type="submit"
              disabled={formStatus === "sending"}
              className="inline-flex items-center gap-2 rounded-full bg-foreground px-5 py-2.5 text-sm font-medium text-background transition-all hover:scale-[1.02] hover:bg-zinc-100 hover:text-zinc-950 active:scale-[0.98] disabled:opacity-50 disabled:hover:scale-100 disabled:hover:bg-foreground disabled:hover:text-background dark:hover:bg-zinc-100 dark:hover:text-zinc-950 dark:disabled:hover:bg-foreground dark:disabled:hover:text-background"
            >
              {formStatus === "sending" ? (
                t("contact.form.sending")
              ) : formStatus === "sent" ? (
                t("contact.form.sent")
              ) : (
                <>
                  {t("contact.form.send")}
                  <Send size={14} />
                </>
              )}
            </button>
          </form>

          {/* Sidebar info */}
          <div className="flex flex-col justify-between lg:col-span-2">
            <div className="space-y-6">
              <div>
                <h3 className="text-[11px] font-medium tracking-wide uppercase text-muted-foreground mb-2">
                  {t("contact.email")}
                </h3>
                <a
                  href="mailto:lucasmatiasneto@gmail.com"
                  className="group inline-flex items-center gap-1.5 text-sm font-medium text-foreground transition-colors hover:text-muted-foreground"
                >
                  lucasmatiasneto@gmail.com
                  <ArrowUpRight
                    size={13}
                    className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  />
                </a>
              </div>
              <div>
                <h3 className="text-[11px] font-medium tracking-wide uppercase text-muted-foreground mb-2">
                  {t("contact.location")}
                </h3>
                <p className="text-sm text-foreground">Coimbra, Portugal</p>
              </div>
              <div>
                <h3 className="text-[11px] font-medium tracking-wide uppercase text-muted-foreground mb-3">
                  {t("contact.socials")}
                </h3>
                <div className="flex gap-2">
                  {socialLinks.map((social) => (
                    <a
                      key={social.label}
                      href={social.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-border text-muted-foreground transition-all hover:border-muted-foreground/40 hover:text-foreground hover:bg-muted"
                      aria-label={social.label}
                    >
                      <social.icon size={15} />
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
