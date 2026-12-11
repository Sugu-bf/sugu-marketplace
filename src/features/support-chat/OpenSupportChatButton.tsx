"use client";

import { MessageCircle } from "@/components/icons";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui";
import { openSupportChat } from "./launcher";

/**
 * Opens the support chat widget of the page. Rendered only on a page that
 * renders <SupportChatWidget />.
 */
export function OpenSupportChatButton({ className }: { className?: string }) {
  const t = useTranslations("messaging.supportChat");
  return (
    <Button type="button" variant="primary" size="md" className={className} onClick={() => openSupportChat()}>
      <MessageCircle size={16} />
      {t("openChat")}
    </Button>
  );
}
