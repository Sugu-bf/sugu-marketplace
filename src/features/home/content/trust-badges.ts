import type { TrustBadge } from "../models/home";
import { CONTACT } from "@/lib/constants";

/**
 * Trust badges shown above the footer of every page.
 *
 * Only what the marketplace actually does: a published product belongs to a
 * verified store (Product::scopePublished), every order has its tracking
 * page, online payment goes through Mobile Money, and the support answers at
 * the one public address. The former badges promised free delivery
 * everywhere, a 24/7 support and "100 % satisfaction", none of which is true.
 *
 * title / subtitle are keys of the "home" namespace, translated at render.
 */
export const TRUST_BADGES: TrustBadge[] = [
  { iconName: "award", title: "trust.verifiedSellers.title", subtitle: "trust.verifiedSellers.subtitle" },
  { iconName: "truck", title: "trust.orderTracking.title", subtitle: "trust.orderTracking.subtitle" },
  { iconName: "shield-check", title: "trust.mobileMoney.title", subtitle: "trust.mobileMoney.subtitle" },
  {
    iconName: "headphones",
    title: "trust.question.title",
    subtitle: "trust.question.subtitle",
    values: { email: CONTACT.email },
  },
];
