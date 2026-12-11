import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

export default function HeaderLogo() {
  const t = useTranslations("nav.header");

  return (
    <Link href="/" aria-label={t("homeLabel")} className="shrink-0 rounded-lg">
      <picture className="block h-10 w-10 sm:w-[120px]">
        <source media="(max-width: 639px)" srcSet="/feredia-symbole-blanc.png" />
        <Image
          src="/feredia-logo-blanc.png"
          alt={t("logoAlt")}
          width={1360}
          height={416}
          className="h-full w-full object-contain"
          fetchPriority="high"
          unoptimized
        />
      </picture>
    </Link>
  );
}
