import styles from "./header.module.css";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

export default function HeaderLogo() {
  const t = useTranslations("nav.header");

  return (
    <Link href="/" aria-label={t("homeLabel")} className={styles.logo}>
      <span role="img" aria-label={t("logoAlt")} />
    </Link>
  );
}
