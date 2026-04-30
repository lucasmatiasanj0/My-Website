"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MessageCircle, X, Send, Loader2, Linkedin, LogOut } from "lucide-react";
import { Locale } from "@/i18n/config";
import { getTranslations } from "@/i18n";

type Role = "user" | "assistant";

type Message = {
  id: string;
  role: Role;
  content: string;
};

type LinkedInUser = {
  sub: string;
  name: string | null;
  givenName: string | null;
  familyName: string | null;
  email: string | null;
  emailVerified: boolean | null;
  picture: string | null;
  locale: string | null;
  connectedAt: number;
};

type MeResponse =
  | { connected: false }
  | { connected: true; user: LinkedInUser };

export function ChatWidget({ locale }: { locale: Locale }) {
  const { t } = getTranslations(locale);
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [user, setUser] = useState<LinkedInUser | null>(null);
  const [authStatus, setAuthStatus] = useState<"idle" | "connecting" | "error">(
    "idle"
  );
  const [authError, setAuthError] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const popupRef = useRef<Window | null>(null);
  // True only between a successful OAuth callback and the next refreshMe()
  // settling. Prevents the profile intro from re-posting on every page load
  // for an already-connected session.
  const justConnectedRef = useRef(false);

  const scrollToBottom = useCallback(() => {
    const el = listRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, []);

  const refreshMe = useCallback(async () => {
    try {
      const res = await fetch("/api/linkedin/me", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as MeResponse;
      setUser(data.connected ? data.user : null);
    } catch {
      /* silent */
    }
  }, []);

  useEffect(() => {
    void refreshMe();
  }, [refreshMe]);

  useEffect(() => {
    setMessages([]);
  }, [locale]);

  useEffect(() => {
    if (!isOpen) return;
    setMessages((prev) => {
      if (prev.length > 0) return prev;
      const firstName = user?.givenName ?? user?.name?.split(" ")[0] ?? null;
      const welcome = firstName
        ? t("chat.welcomeNamed", { name: firstName })
        : t("chat.welcome");
      return [{ id: "welcome", role: "assistant", content: welcome }];
    });
  }, [isOpen, t, user]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping, scrollToBottom]);

  useEffect(() => {
    if (!isOpen) return;
    const id = window.setTimeout(() => inputRef.current?.focus(), 320);
    return () => window.clearTimeout(id);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data as
        | { type?: string; ok?: boolean; message?: string | null }
        | undefined;
      if (!data || data.type !== "linkedin-oauth") return;
      if (data.ok) {
        setAuthStatus("idle");
        setAuthError(null);
        justConnectedRef.current = true;
        void refreshMe();
      } else {
        setAuthStatus("error");
        setAuthError(data.message ?? t("chat.linkedin.error"));
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [refreshMe, t]);

  useEffect(() => {
    if (!user) return;
    if (!justConnectedRef.current) return;
    justConnectedRef.current = false;

    const fullName = user.name?.trim() || null;
    const firstName =
      user.givenName?.trim() ||
      (fullName ? fullName.split(/\s+/)[0] : null);

    const intro = firstName
      ? t("chat.linkedin.profileIntro", { name: firstName })
      : t("chat.linkedin.profileIntroAnonymous");

    const lines: string[] = [intro, ""];

    if (fullName) {
      lines.push(`• ${t("chat.linkedin.profileFieldName")}: ${fullName}`);
    }
    if (user.givenName && user.givenName !== fullName) {
      lines.push(
        `• ${t("chat.linkedin.profileFieldGivenName")}: ${user.givenName}`
      );
    }
    if (user.familyName) {
      lines.push(
        `• ${t("chat.linkedin.profileFieldFamilyName")}: ${user.familyName}`
      );
    }
    if (user.email) {
      const verified =
        user.emailVerified === true
          ? ` (${t("chat.linkedin.profileVerified")})`
          : user.emailVerified === false
            ? ` (${t("chat.linkedin.profileUnverified")})`
            : "";
      lines.push(`• ${t("chat.linkedin.profileFieldEmail")}: ${user.email}${verified}`);
    }
    if (user.locale) {
      lines.push(`• ${t("chat.linkedin.profileFieldLocale")}: ${user.locale}`);
    }
    if (user.sub) {
      lines.push(`• ${t("chat.linkedin.profileFieldId")}: ${user.sub}`);
    }
    if (user.connectedAt) {
      try {
        const time = new Intl.DateTimeFormat(locale, {
          dateStyle: "medium",
          timeStyle: "short",
        }).format(new Date(user.connectedAt));
        lines.push(
          `• ${t("chat.linkedin.profileFieldConnectedAt")}: ${time}`
        );
      } catch {
        /* fallback: skip if Intl chokes on locale */
      }
    }

    lines.push("");
    lines.push(t("chat.linkedin.profilePrivacy"));

    setMessages((prev) => [
      ...prev,
      {
        id: `a-li-${user.sub}-${user.connectedAt}`,
        role: "assistant",
        content: lines.join("\n"),
      },
    ]);
  }, [user, t, locale]);

  const startLinkedInLogin = () => {
    setAuthError(null);
    setAuthStatus("connecting");

    const w = 520;
    const h = 640;
    const y = window.top
      ? window.top.outerHeight / 2 + window.top.screenY - h / 2
      : 100;
    const x = window.top
      ? window.top.outerWidth / 2 + window.top.screenX - w / 2
      : 100;

    const popup = window.open(
      "/api/linkedin/start",
      "linkedin-oauth",
      `width=${w},height=${h},left=${x},top=${y},popup=1`
    );
    if (!popup) {
      setAuthStatus("error");
      setAuthError(t("chat.linkedin.popupBlocked"));
      return;
    }
    popupRef.current = popup;

    const interval = window.setInterval(() => {
      if (!popupRef.current || popupRef.current.closed) {
        window.clearInterval(interval);
        setAuthStatus((s) => (s === "connecting" ? "idle" : s));
        void refreshMe();
      }
    }, 600);
  };

  const disconnectLinkedIn = async () => {
    try {
      await fetch("/api/linkedin/logout", { method: "POST" });
    } catch {
      /* silent */
    }
    setUser(null);
  };

  const sendMessage = async () => {
    const text = input.trim();
    if (!text || isTyping) return;

    const userMsg: Message = {
      id: `u-${Date.now()}`,
      role: "user",
      content: text,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsTyping(true);

    const apiMessages = [...messages, userMsg]
      .filter(
        (m) =>
          (m.role === "user" || m.role === "assistant") &&
          m.id !== "welcome"
      )
      .map(({ role, content }) => ({ role, content }));

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          locale,
          messages: apiMessages,
        }),
      });
      const data = (await res.json()) as { reply?: string; error?: string };

      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: "assistant",
            content: data.error ?? t("chat.errorGeneric"),
          },
        ]);
        return;
      }

      if (!data.reply) {
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: "assistant",
            content: t("chat.errorGeneric"),
          },
        ]);
        return;
      }

      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: "assistant", content: data.reply! },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: t("chat.errorNetwork"),
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage();
  };

  const displayName =
    user?.givenName ?? user?.name?.split(" ")[0] ?? user?.name ?? "";

  return (
    <>
      <button
        type="button"
        data-native-cursor
        aria-hidden={!isOpen}
        className={`fixed inset-0 z-[10040] bg-background/60 backdrop-blur-[2px] transition-opacity duration-300 md:hidden ${
          isOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        tabIndex={-1}
        onClick={() => setIsOpen(false)}
      />

      <aside
        id="chat-widget-panel"
        data-native-cursor
        role="dialog"
        aria-modal="true"
        aria-label={t("chat.title")}
        className={`fixed inset-y-0 right-0 z-[10050] flex w-full max-w-md flex-col border-l border-border bg-card shadow-2xl transition-transform duration-300 ease-out motion-reduce:transition-none ${
          isOpen ? "translate-x-0" : "translate-x-full pointer-events-none"
        }`}
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-4 py-3">
          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold text-foreground">{t("chat.title")}</h2>
            <p className="truncate text-xs text-muted-foreground">{t("chat.subtitle")}</p>
          </div>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-background text-foreground transition-colors hover:bg-accent"
            aria-label={t("chat.closeChat")}
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </header>

        <div className="shrink-0 border-b border-border px-4 py-3">
          {user ? (
            <div className="flex items-center gap-3">
              {user.picture ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={user.picture}
                  alt={displayName || "LinkedIn avatar"}
                  width={36}
                  height={36}
                  referrerPolicy="no-referrer"
                  className="h-9 w-9 shrink-0 rounded-full border border-border object-cover"
                />
              ) : (
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-muted text-xs font-semibold text-muted-foreground">
                  {(displayName || "?").slice(0, 1).toUpperCase()}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground">
                  {t("chat.linkedin.connected", { name: displayName || "LinkedIn" })}
                </p>
                {user.email && (
                  <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => void disconnectLinkedIn()}
                className="flex h-8 shrink-0 items-center gap-1 rounded-lg border border-border bg-background px-2.5 text-xs text-foreground transition-colors hover:bg-accent"
                aria-label={t("chat.linkedin.disconnect")}
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden />
                <span className="hidden sm:inline">{t("chat.linkedin.disconnect")}</span>
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <button
                type="button"
                onClick={startLinkedInLogin}
                disabled={authStatus === "connecting"}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#0A66C2] px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-[#004182] disabled:opacity-60"
              >
                {authStatus === "connecting" ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                ) : (
                  <Linkedin className="h-4 w-4" aria-hidden />
                )}
                {authStatus === "connecting"
                  ? t("chat.linkedin.connecting")
                  : t("chat.linkedin.connect")}
              </button>
              <p className="text-[10px] leading-snug text-muted-foreground">
                {t("chat.linkedin.consent")}
              </p>
              {authStatus === "error" && authError && (
                <p className="text-[11px] text-destructive">{authError}</p>
              )}
            </div>
          )}
        </div>

        <div
          ref={listRef}
          className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4"
        >
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[85%] whitespace-pre-line break-words rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed ${
                  m.role === "user"
                    ? "bg-primary text-primary-foreground"
                    : "border border-border bg-muted/50 text-foreground"
                }`}
              >
                {m.content}
              </div>
            </div>
          ))}
          {isTyping && (
            <div className="flex justify-start">
              <div className="flex items-center gap-2 rounded-2xl border border-border bg-muted/50 px-3.5 py-2.5 text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                <span className="text-xs">{t("chat.thinking")}</span>
              </div>
            </div>
          )}
        </div>

        <form onSubmit={onSubmit} className="shrink-0 border-t border-border p-3">
          <div className="flex gap-2">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  if (isTyping) return;
                  void sendMessage();
                }
              }}
              rows={2}
              placeholder={t("chat.placeholder")}
              className="min-h-[44px] flex-1 resize-none rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/40 focus:border-muted-foreground focus:outline-none transition-colors"
              aria-label={t("chat.placeholder")}
            />
            <button
              type="submit"
              disabled={!input.trim() || isTyping}
              className="flex h-[44px] w-11 shrink-0 items-center justify-center self-end rounded-lg bg-primary text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
              aria-label={t("chat.send")}
            >
              <Send className="h-4 w-4" aria-hidden />
            </button>
          </div>
          <p className="mt-2 text-[10px] text-muted-foreground">{t("chat.disclaimer")}</p>
        </form>
      </aside>

      <button
        type="button"
        data-native-cursor
        onClick={() => setIsOpen((o) => !o)}
        className={`fixed bottom-6 right-6 z-[10050] flex h-14 w-14 items-center justify-center rounded-full border border-border bg-primary text-primary-foreground shadow-lg transition-transform hover:scale-105 active:scale-95 motion-reduce:transition-none ${
          isOpen ? "scale-0 opacity-0 pointer-events-none" : "scale-100 opacity-100"
        }`}
        aria-expanded={isOpen}
        aria-controls="chat-widget-panel"
        aria-label={isOpen ? t("chat.closeChat") : t("chat.openChat")}
      >
        <MessageCircle className="h-6 w-6" aria-hidden />
      </button>
    </>
  );
}
