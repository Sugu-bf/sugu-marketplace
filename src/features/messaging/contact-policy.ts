/**
 * Contact details the server keeps out of buyer ↔ seller conversations:
 * phone numbers, e-mails, links outside SUGU. It replaces them in the text
 * (« [numéro masqué] »…); the conversation says what it masks
 * (`contact_policy.masked`), a message what was masked in it
 * (`metadata.masked`). An answer without them means nothing is masked.
 */
import type { useTranslations } from "next-intl";
import type { Conversation, Message } from "@/lib/messaging/types";
import { intlLocale } from "@/i18n/locales";

/** A translator for the `messaging` namespace (client or server). */
export type MessagingTranslator = ReturnType<typeof useTranslations<"messaging">>;

export type MaskedContactKind = "phone" | "email" | "link";

const KINDS: readonly MaskedContactKind[] = ["phone", "email", "link"];

const LABEL_KEYS = {
  phone: "contactPolicy.kinds.phone",
  email: "contactPolicy.kinds.email",
  link: "contactPolicy.kinds.link",
} as const satisfies Record<MaskedContactKind, string>;

function knownKinds(value: unknown): MaskedContactKind[] {
  if (!Array.isArray(value)) return [];
  return KINDS.filter((kind) => value.includes(kind));
}

/** What this conversation masks; empty when absent or unreadable. */
export function conversationMaskedKinds(
  conversation: Pick<Conversation, "contact_policy"> | null | undefined,
): MaskedContactKind[] {
  return knownKinds(conversation?.contact_policy?.masked);
}

/** What the server masked in this message; empty when nothing was. */
export function messageMaskedKinds(message: Pick<Message, "metadata">): MaskedContactKind[] {
  const metadata = message.metadata;
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) return [];
  return knownKinds((metadata as Record<string, unknown>).masked);
}

/**
 * The notice shown above the composer, naming only what is masked.
 * Null when nothing is.
 */
export function contactPolicyNotice(
  kinds: readonly MaskedContactKind[],
  t: MessagingTranslator,
  locale: string,
): string | null {
  if (kinds.length === 0) return null;
  const labels = kinds.map((kind) => t(LABEL_KEYS[kind]));
  const list = new Intl.ListFormat(intlLocale(locale), { style: "long", type: "conjunction" }).format(labels);
  return t("contactPolicy.notice", { list });
}
