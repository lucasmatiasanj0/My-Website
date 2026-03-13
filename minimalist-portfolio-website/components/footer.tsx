import { Locale } from "@/i18n/config";
import { getTranslations } from "@/i18n";

export function Footer({ locale }: { locale: Locale }) {
  const { t } = getTranslations(locale);

  return (
    <footer className="border-t border-border px-6 py-8">
      <div className="mx-auto flex max-w-3xl flex-col items-center justify-between gap-3 sm:flex-row">
        <p className="text-[11px] text-muted-foreground tracking-wide">
          {t("footer.designedBy")}
        </p>
        <div className="flex items-center gap-4">
          <a
            href="#"
            className="text-[11px] text-muted-foreground tracking-wide transition-colors hover:text-foreground"
          >
            {t("footer.backToTop")}
          </a>
          <span className="text-muted-foreground/30">{"/"}</span>
          <p className="text-[11px] text-muted-foreground tracking-wide">
            {t("footer.builtWith")}
          </p>
        </div>
      </div>
    </footer>
  );
}
