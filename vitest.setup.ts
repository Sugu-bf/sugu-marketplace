// Global setup — jest-dom matchers and the network guard. Harmless for all tests.
//
// MSW is intentionally NOT started globally: tests like
// src/lib/api/__tests__/client.test.ts stub global.fetch directly, and a
// global MSW interceptor would change the call signature they assert on.
// Network-mocking tests opt in with `setupMswServer()` from
// "@/test/msw/setup" instead.
//
// The network guard makes any real request to a Sugu host fail (see
// src/test/network-guard.ts): tests never touch production.
import "@testing-library/jest-dom/vitest";
import { installNetworkGuard } from "./src/test/network-guard";

installNetworkGuard();

// ─── next-intl ───────────────────────────────────────────────
// Les composants traduits se rendent sans <NextIntlClientProvider>, avec les
// vrais catalogues (français par défaut, voir src/test/intl.ts). Une clé
// absente fait échouer le test au lieu d'afficher « namespace.key ».
import { vi, afterEach } from "vitest";
import { getTestLocale, resetTestLocale, testFormatter, testMessages, testTranslator } from "./src/test/intl";

afterEach(() => resetTestLocale());

vi.mock("next-intl", async (importOriginal) => {
  const actual = await importOriginal<typeof import("next-intl")>();
  return {
    ...actual,
    useTranslations: (namespace?: string) => testTranslator(namespace),
    useLocale: () => getTestLocale(),
    useFormatter: () => testFormatter(),
    useMessages: () => testMessages(),
    useTimeZone: () => "Africa/Ouagadougou",
    useNow: () => new Date(),
    NextIntlClientProvider: ({ children }: { children: React.ReactNode }) => children,
  };
});

vi.mock("next-intl/server", async () => ({
  getTranslations: async (arg?: string | { namespace?: string; locale?: string }) =>
    testTranslator(typeof arg === "string" ? arg : arg?.namespace, (typeof arg === "object" && arg?.locale ? arg.locale : getTestLocale()) as never),
  getLocale: async () => getTestLocale(),
  getFormatter: async () => testFormatter(),
  getMessages: async () => testMessages(),
  getTimeZone: async () => "Africa/Ouagadougou",
  getNow: async () => new Date(),
  setRequestLocale: () => {},
  getRequestConfig: (fn: unknown) => fn,
}));

// Navigation localisée : en test, mêmes objets que next/link et
// next/navigation (que beaucoup de tests simulent déjà).
vi.mock("@/i18n/navigation", async () => {
  const link = await import("next/link");
  const navigation = await import("next/navigation");
  // Un test qui simule next/navigation sans usePathname : chemin "/".
  const safe = <T,>(read: () => T, fallback: T): T => {
    try {
      return read();
    } catch {
      return fallback;
    }
  };
  return {
    Link: link.default,
    useRouter: () => navigation.useRouter(),
    usePathname: () => safe(() => navigation.usePathname(), "/"),
    redirect: (arg: string | { href: string }) => navigation.redirect(typeof arg === "string" ? arg : arg.href),
    permanentRedirect: (arg: string | { href: string }) =>
      navigation.permanentRedirect(typeof arg === "string" ? arg : arg.href),
    getPathname: ({ href }: { href: string }) => href,
  };
});
