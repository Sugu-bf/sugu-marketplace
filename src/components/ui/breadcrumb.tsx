import { Link } from "@/i18n/navigation";
import { ChevronRight, Home } from "@/components/icons";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface BreadcrumbProps {
  items: BreadcrumbItem[];
  className?: string;
}

/**
 * Reusable breadcrumb navigation component.
 * Server component — no interaction needed.
 */
function Breadcrumb({ items, className }: BreadcrumbProps) {
  const t = useTranslations("common.breadcrumb");
  return (
    <nav aria-label={t("label")} className={cn("flex items-center", className)}>
      <ol className="flex items-center gap-1.5 text-sm">
        <li>
          <Link
            href="/"
            className="flex items-center gap-1 text-muted-foreground transition-colors duration-200 hover:text-primary"
          >
            <Home size={14} />
            <span className="sr-only">{t("home")}</span>
          </Link>
        </li>
        {items.map((item, idx) => (
          <li key={idx} className="flex items-center gap-1.5">
            <ChevronRight
              size={12}
              className="text-muted-foreground/50"
              aria-hidden="true"
            />
            {item.href ? (
              <Link
                href={item.href}
                className="text-muted-foreground transition-colors duration-200 hover:text-primary"
              >
                {item.label}
              </Link>
            ) : (
              <span className="font-medium text-foreground">{item.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export { Breadcrumb };
