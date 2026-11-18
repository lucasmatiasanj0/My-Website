"use client";

import React from "react";
import { useRef, useState } from "react";
import { useInView } from "@/hooks/use-in-view";
import { Linkedin, Mail, Send, ArrowUpRight } from "lucide-react";
import { Locale } from "@/i18n/config";
import { getTranslations } from "@/i18n";

/**
 * FormSubmit forwards the message to the owner's inbox. Set NEXT_PUBLIC_CONTACT_FORM_ID to the
 * private ID from the activation email to keep the plain address out of the request.
 */
const FORM_TARGET = process.env.NEXT_PUBLIC_CONTACT_FORM_ID || "lucasmatiasanjo@gmail.com";

const socialLinks = [
  { label: "LinkedIn", href: "https://linkedin.com", icon: Linkedin },
  { label: "Email", href: "mailto:lucasmatiasanjo@gmail.com", icon: Mail },
];

export function Contact({ locale }: { locale: Locale }) {
  const { t } = getTranslations(locale);
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { threshold: 0.15 });
  const [formStatus, setFormStatus] = useState<
    "idle" | "sending" | "sent" | "error"
  >("idle");

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    setFormStatus("sending");
    const values = {
      name: String(data.get("name") ?? ""),
      email: String(data.get("email") ?? ""),
      message: String(data.get("message") ?? ""),
    };
    // FormSubmit only answers once it has sent the email, which can take 10s on a phone.
    // After a short wait, show the message as sent and keep confirming in the background;
    // if it really fails, bring back what was typed and show the error.
    let settled = false;
    const optimistic = window.setTimeout(() => {
      if (settled) return;
      form.reset();
      setFormStatus("sent");
      window.setTimeout(() => setFormStatus((s) => (s === "sent" ? "idle" : s)), 4000);
    }, 1500);
    try {
      // Sent straight from the visitor's browser: FormSubmit refuses requests that
      // come from hosting providers' servers, so a server-side relay does not work.
      const res = await fetch(`https://formsubmit.co/ajax/${FORM_TARGET}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          ...values,
          _honey: data.get("_honey"),
          _replyto: values.email,
          _subject: `Portfolio contact from ${values.name}`,
          _template: "table",
          _captcha: "false",
        }),
      });
      const result = (await res.json().catch(() => null)) as { success?: string | boolean } | null;
      if (!res.ok || !result || result.success === false || result.success === "false") {
        throw new Error("send failed");
      }
      settled = true;
      window.clearTimeout(optimistic);
      form.reset();
      setFormStatus("sent");
      window.setTimeout(() => setFormStatus((s) => (s === "sent" ? "idle" : s)), 4000);
    } catch {
      settled = true;
      window.clearTimeout(optimistic);
      for (const [key, value] of Object.entries(values)) {
        const field = form.elements.namedItem(key);
        if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) {
          if (!field.value) field.value = value;
        }
      }
      setFormStatus("error");
    }
  };

  return (
    <section id="contact" className="relative py-32 px-6">
      <div
        ref={ref}
        className={`mx-auto max-w-4xl transition duration-700 ease-out ${
          isInView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-10"
        }`}
      >

        <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-4xl text-balance">
          {t("contact.heading")}
        </h2>
        <p className="mt-3 text-base text-muted-foreground max-w-[52ch]">
          {t("contact.description")}
        </p>

        <div className="mt-12 grid grid-cols-1 gap-12 lg:grid-cols-5">
          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4 lg:col-span-3">
            <input
              type="text"
              name="_honey"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              className="hidden"
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="name"
                  className="mb-1.5 block text-xs font-medium text-muted-foreground"
                >
                  {t("contact.form.name")}
                </label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  required
                  className="w-full rounded-lg border border-border bg-card px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/70 focus-visible:border-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 transition-colors"
                  placeholder={t("contact.form.namePlaceholder")}
                />
              </div>
              <div>
                <label
                  htmlFor="email"
                  className="mb-1.5 block text-xs font-medium text-muted-foreground"
                >
                  {t("contact.form.email")}
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  spellCheck={false}
                  required
                  className="w-full rounded-lg border border-border bg-card px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/70 focus-visible:border-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 transition-colors"
                  placeholder={t("contact.form.emailPlaceholder")}
                />
              </div>
            </div>
            <div>
              <label
                htmlFor="message"
                className="mb-1.5 block text-xs font-medium text-muted-foreground"
              >
                {t("contact.form.message")}
              </label>
              <textarea
                id="message"
                name="message"
                required
                rows={5}
                className="w-full resize-none rounded-lg border border-border bg-card px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/70 focus-visible:border-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 transition-colors"
                placeholder={t("contact.form.messagePlaceholder")}
              />
            </div>
            <button
              type="submit"
              disabled={formStatus === "sending"}
              className="inline-flex items-center gap-2 rounded-full bg-foreground px-6 py-3 text-sm font-medium text-background transition duration-200 hover:bg-foreground/85 active:scale-[0.98] disabled:opacity-50"
            >
              {formStatus === "sending" ? (
                t("contact.form.sending")
              ) : formStatus === "sent" ? (
                t("contact.form.sent")
              ) : (
                <>
                  {t("contact.form.send")}
                  <Send size={14} aria-hidden="true" />
                </>
              )}
            </button>
            <p role="status" aria-live="polite" className="text-sm text-red-400">
              {formStatus === "error" ? t("contact.form.error") : ""}
            </p>
          </form>

          {/* Sidebar info */}
          <div className="flex flex-col justify-between lg:col-span-2">
            <div className="space-y-6">
              <div>
                <h3 className="text-xs font-medium text-muted-foreground mb-2">
                  {t("contact.email")}
                </h3>
                <a
                  href="mailto:lucasmatiasanjo@gmail.com"
                  className="group inline-flex items-center gap-1.5 text-sm font-medium text-foreground transition-colors hover:text-brand"
                >
                  lucasmatiasanjo@gmail.com
                  <ArrowUpRight
                    aria-hidden="true"
                    size={13}
                    className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  />
                </a>
              </div>
              <div>
                <h3 className="text-xs font-medium text-muted-foreground mb-2">
                  {t("contact.location")}
                </h3>
                <p className="text-sm text-foreground">Coimbra, Portugal</p>
              </div>
              <div>
                <h3 className="text-xs font-medium text-muted-foreground mb-3">
                  {t("contact.socials")}
                </h3>
                <div className="flex gap-2">
                  {socialLinks.map((social) => (
                    <a
                      key={social.label}
                      href={social.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-border text-muted-foreground transition hover:border-muted-foreground/40 hover:text-foreground hover:bg-muted"
                      aria-label={social.label}
                    >
                      <social.icon size={15} aria-hidden="true" />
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
