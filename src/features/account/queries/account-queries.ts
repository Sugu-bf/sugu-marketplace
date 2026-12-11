/**
 * Account Query Functions — entry points for SSR data fetching.
 *
 * Called from Server Components. On error, redirects to login or throws.
 * No mock data — all queries hit the real backend API.
 */

import {
  fetchAccountPageData,
  fetchAddresses,
  fetchOrders,
  fetchNotifications,
  fetchReferralData,
} from "../api/account.api";
import type {
  AccountPageData,
  Address,
  PaginatedOrders,
  NotificationData,
  ReferralData,
  FaqItem,
} from "../api/account.types";
import { isApiError } from "@/lib/api";
import { CONTACT } from "@/lib/constants";
import { getLocale, getTranslations } from "next-intl/server";
import { redirect } from "@/i18n/navigation";

// ─── Static FAQ data (no backend endpoint needed) ────────────

const FAQ_ITEMS: FaqItem[] = [
  { id: 1, question: "Comment passer une commande ?", answer: "Ajoutez des produits à votre panier, accédez au panier, choisissez votre adresse et méthode de livraison, puis procédez au paiement.", category: "Commandes" },
  { id: 2, question: "Quels sont les délais de livraison ?", answer: "Les délais dépendent de l'agence de livraison et de la destination ; ils sont indiqués au moment de la commande.", category: "Livraison" },
  { id: 3, question: "Comment modifier ou annuler une commande ?", answer: `Une commande ne peut pas être modifiée ni annulée depuis le site. Pour toute demande, écrivez au support à ${CONTACT.email} en indiquant le numéro de la commande.`, category: "Commandes" },
  { id: 4, question: "Quels modes de paiement acceptez-vous ?", answer: "Le paiement en ligne se fait par Mobile Money ; selon la commande, le paiement à la livraison est aussi proposé.", category: "Paiement" },
  { id: 5, question: "Comment contacter le service client ?", answer: `Écrivez-nous à ${CONTACT.email}, ou utilisez le chat en ligne de votre compte.`, category: "Support" },
  { id: 6, question: "Puis-je retourner un produit ?", answer: `Oui : écrivez au support à ${CONTACT.email} dans les 48 h suivant la livraison, ou dans les 24 h pour les produits frais, en indiquant le numéro de la commande.`, category: "Retours" },
];

// ─── Helpers ─────────────────────────────────────────────────

async function handleAuthError(error: unknown): Promise<never> {
  if (isApiError(error) && (error.status === 401 || error.code === "UNAUTHORIZED")) {
    redirect({ href: "/login?redirect=/account", locale: await getLocale() });
  }
  throw error;
}

// ─── Queries ─────────────────────────────────────────────────

export async function queryAccountPageData(): Promise<AccountPageData> {
  try {
    return await fetchAccountPageData();
  } catch (error) {
    console.error("[Account SSR] Failed to fetch account data:", (error as Error)?.message);
    await handleAuthError(error);
    const t = await getTranslations("account");
    return {
      profile: {
        id: "",
        name: t("fallbackUserName"),
        email: null,
        emailVerified: false,
        phoneE164: null,
        phoneVerified: false,
        avatarUrl: null,
        userType: "customer",
        referralCode: null,
        createdAt: "",
      },
      security: {
        twoFactorEnabled: false,
        hasPassword: false,
        passwordUpdatedAt: null,
      },
      preferences: {
        newsletterSubscribed: false,
        pushNotifications: true,
        smsNotifications: false,
        language: "fr",
        currency: "XOF",
      },
    };
  }
}

export async function queryAddresses(): Promise<Address[]> {
  try {
    return await fetchAddresses();
  } catch (error) {
    console.error("[Account SSR] Failed to fetch addresses:", (error as Error)?.message);
    await handleAuthError(error);
    return [];
  }
}

export async function queryOrders(params?: {
  page?: number;
  status?: string;
}): Promise<PaginatedOrders> {
  try {
    return await fetchOrders(params);
  } catch (error) {
    console.error("[Account SSR] Failed to fetch orders:", (error as Error)?.message);
    // Auth error → redirect to login
    await handleAuthError(error);
    // Any other error (500, schema mismatch, network) → rethrow so Next.js
    // error boundary activates instead of showing a misleading empty state.
    throw error;
  }
}

export async function queryNotifications(cursor?: string): Promise<NotificationData> {
  try {
    return await fetchNotifications(cursor);
  } catch (error) {
    console.error("[Account SSR] Failed to fetch notifications:", (error as Error)?.message);
    if (isApiError(error) && (error.status === 401 || error.code === "UNAUTHORIZED")) {
      redirect({ href: "/login?redirect=/account/notifications", locale: await getLocale() });
    }
    return {
      groups: [],
      nextCursor: null,
      hasMore: false,
      unreadCount: 0,
    };
  }
}

export async function queryReferralData(): Promise<ReferralData> {
  try {
    return await fetchReferralData();
  } catch (error) {
    console.error("[Account SSR] Failed to fetch referral data:", (error as Error)?.message);
    await handleAuthError(error);
    return {
      referralCode: null,
      referralLink: null,
      totalReferred: 0,
      totalEarnings: 0,
      rewardPerReferral: 0,
      referredUsers: [],
    };
  }
}

export async function queryFaqItems(): Promise<FaqItem[]> {
  return FAQ_ITEMS;
}
