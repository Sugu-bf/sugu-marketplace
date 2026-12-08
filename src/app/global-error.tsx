"use client";

import { useParams } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import { ErrorFallback } from "@/components/ErrorFallback";
import { DEFAULT_LOCALE, DEFAULT_TIME_ZONE, normalizeLocale } from "@/i18n/locales";
import frErrors from "../../messages/fr/errors.json";
import enErrors from "../../messages/en/errors.json";
import "./globals.css";

const ERRORS = { fr: frErrors, en: enErrors } as const;

/**
 * Last-resort boundary: an error in the root layout itself (branding,
 * providers). It replaces the root layout, hence its own <html> and <body>
 * and its own (minimal) translation provider.
 */
export default function GlobalError(props: { error: Error & { digest?: string }; reset: () => void }) {
  const params = useParams<{ locale?: string }>();
  const locale = normalizeLocale(params?.locale) ?? DEFAULT_LOCALE;
  return (
    <html lang={locale}>
      <body className="font-sans antialiased">
        <NextIntlClientProvider locale={locale} timeZone={DEFAULT_TIME_ZONE} messages={{ errors: ERRORS[locale] } as never}>
          <main>
            <ErrorFallback {...props} />
          </main>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
