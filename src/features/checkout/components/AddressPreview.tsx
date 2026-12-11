import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { Link } from "@/i18n/navigation";
import { MapPin, Phone, Home, Briefcase, Users, Crosshair } from "@/components/icons";
import type { Address } from "@/features/account";
import { addressLabelKey, formatAddressLines } from "../utils/address";

// ─── Icon mapping for address labels ─────────────────────────

const LABEL_ICONS: Record<string, React.ReactNode> = {
  Domicile: <Home size={16} />,
  Bureau: <Briefcase size={16} />,
  Famille: <Users size={16} />,
};

function getLabelIcon(label: string) {
  return LABEL_ICONS[label] ?? <MapPin size={16} />;
}

// ─── Props ───────────────────────────────────────────────────

interface AddressPreviewProps {
  address: Address;
  onEdit?: () => void;
  className?: string;
}

/**
 * Shipping address preview card — shows the selected delivery address.
 * Supports both server (link to /account/addresses) and client (onEdit callback) modes.
 */
function AddressPreview({ address, onEdit, className }: AddressPreviewProps) {
  const t = useTranslations("checkout");
  const labelKey = addressLabelKey(address.label);
  return (
    <div
      className={cn(
        "rounded-2xl border border-border-light bg-background p-5 transition-all duration-200 hover:shadow-sm",
        className
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex gap-3">
          {/* Address label icon */}
          <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary">
            {getLabelIcon(address.label)}
          </div>

          {/* Address details */}
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-foreground">
                {t("addressPreview.title")}
              </h3>
              <span className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                {labelKey ? t(`addressLabels.${labelKey}`) : address.label}
              </span>
            </div>
            <p className="text-sm text-foreground font-medium">
              {address.fullName}
            </p>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {formatAddressLines(address).map((line, i) => (
                <span key={i} className="block">
                  {line}
                </span>
              ))}
            </p>
            {address.phone && (
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground mt-1">
                <Phone size={12} />
                {address.phone}
              </p>
            )}
            {address.latitude !== null && address.longitude !== null && (
              <p className="flex items-center gap-1.5 text-xs text-success mt-1">
                <Crosshair size={12} />
                {t("addressPreview.gpsSaved")}
              </p>
            )}
          </div>
        </div>

        {/* Edit button */}
        {onEdit ? (
          <button
            onClick={onEdit}
            className="text-sm font-semibold text-primary hover:text-primary-dark transition-colors flex-shrink-0"
          >
            {t("addressPreview.edit")}
          </button>
        ) : (
          <Link
            href="/account/addresses"
            className="text-sm font-semibold text-primary hover:text-primary-dark transition-colors flex-shrink-0"
          >
            {t("addressPreview.edit")}
          </Link>
        )}
      </div>
    </div>
  );
}

export { AddressPreview };
