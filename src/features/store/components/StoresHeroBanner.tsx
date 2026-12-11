import { Store } from "@/components/icons";
import { useTranslations } from "next-intl";
import { Container } from "@/components/ui";

/**
 * Hero for /stores — same clean card language as fournisseurs / newsletter.
 * No count: the vendors API gives none.
 */
export default function StoresHeroBanner() {
  const t = useTranslations("catalog.stores.hero");
  return (
    <Container as="section" className="pb-2">
      <div className="rounded-2xl border border-border-light bg-white p-5 sm:p-8 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6">
          <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-primary/10">
            <Store size={22} className="text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold text-foreground">
              {t("title")}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground leading-relaxed max-w-2xl">
              {t("text")}
            </p>
          </div>
        </div>
      </div>
    </Container>
  );
}
