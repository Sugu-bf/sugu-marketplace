import type { EcosystemPageContent } from "@/components/marketing/EcosystemPage";

/**
 * Structure of the ecosystem pages. The texts live in messages/<lang>/ecosystem.json
 * under pages.<key> (eyebrow, title, description, intro, features.<feature>, cta,
 * secondaryCta, metaTitle).
 */
export const ecosystemPages = {
  acheter: {
    key: "acheter",
    path: "/acheter",
    features: ["products", "stores", "tracking", "payment"],
    cta: { href: "/search" },
    secondaryCta: { href: "/stores" },
  },
  vendeurs: {
    key: "vendeurs",
    path: "/vendeurs",
    features: ["catalog", "orders", "delivery", "activity"],
    cta: { href: "https://pro.feredia.com/vendeurs", external: true },
    secondaryCta: { href: "/fournisseurs" },
  },
  "agences-de-livraison": {
    key: "agencesDeLivraison",
    path: "/agences-de-livraison",
    features: ["missions", "assignment", "statuses", "history"],
    cta: { href: "https://pro.feredia.com/agences-de-livraison", external: true },
    secondaryCta: { href: "https://pro.feredia.com/fonctionnalites", external: true },
  },
  coursiers: {
    key: "coursiers",
    path: "/coursiers",
    features: ["mission", "progress", "validation", "activity"],
    cta: { href: "https://pro.feredia.com/coursiers", external: true },
    secondaryCta: { href: "https://pro.feredia.com/signup/driver", external: true },
  },
  sugupay: {
    key: "sugupay",
    path: "/sugupay",
    features: ["order", "mobileMoney", "status", "support"],
    cta: { href: "https://sugupay.net/", external: true },
    secondaryCta: { href: "https://sugupay.net/fonctionnement", external: true },
  },
} satisfies Record<string, EcosystemPageContent>;
