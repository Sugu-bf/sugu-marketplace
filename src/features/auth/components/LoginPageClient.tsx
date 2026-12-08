"use client";

import { useState, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import {
  Loader2, ArrowRight, Phone,
  ExternalLink,
} from "lucide-react";
import { OtpInput } from "@/components/ui";
import { CountryCodeSelector } from "./CountryCodeSelector";
import { GoogleSignInButton } from "./GoogleSignInButton";
import {
  checkPhone,
  sendPhoneOtp,
  verifyOtp,
  OTP_TYPE,
  getAuthErrorMessage,
  safeRelativePath,
} from "../services/auth-service";
import type { AuthUserProfile } from "../services/auth-service";
import { isApiError } from "@/lib/api/errors";
import { mockCountryCodes } from "../mocks/auth";
import type { SocialProviderConfig } from "../mocks/auth";
import type { CountryCode } from "../models/auth";

// Le PIN est SUPPRIMÉ — l'auth téléphone est OTP-only.
//   phone        → saisie du numéro
//   otp-verify   → code reçu par SMS → tokens
//   not-found    → numéro inconnu → invite à s'inscrire
type PhoneLoginStep = "phone" | "otp-verify" | "not-found";

interface LoginPageClientProps {
  socialProviders: SocialProviderConfig[];
}

function LoginPageClient({ socialProviders: _ }: LoginPageClientProps) {
  const searchParams = useSearchParams();
  const t = useTranslations("auth.login");
  const tc = useTranslations("auth.common");
  const tErrors = useTranslations("auth.errors");
  // Open-redirect defence (safeRelativePath bloque `//evil.com`, `/\evil`,
  // les URLs absolues et les caractères de contrôle).
  const safeRedirect = safeRelativePath(searchParams.get("redirect"));

  // ─── State ────────────────────────────────────────────────
  const [step,            setStep]            = useState<PhoneLoginStep>("phone");
  const [phone,           setPhone]           = useState("");
  const [selectedCountry, setSelectedCountry] = useState<CountryCode>(
    mockCountryCodes.find((c) => c.code === "BF") ?? mockCountryCodes[0]
  );
  const [otpIdentifier, setOtpIdentifier] = useState("");
  const [otpExpiresIn,  setOtpExpiresIn]  = useState(0);
  const [resendCooldown, setResendCooldown] = useState(0);
  // 429 sur la vérification du numéro : secondes avant de pouvoir réessayer.
  const [rateLimitWait, setRateLimitWait] = useState(0);

  const [loading,    setLoading]    = useState(false);
  const [error,      setError]      = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  // Incrémenté à chaque erreur OTP → force le reset (remontage) de l'OtpInput
  // pour empêcher onComplete de refirer si l'user corrige un seul chiffre.
  const [otpAttemptKey, setOtpAttemptKey] = useState(0);

  // ─── Helpers ──────────────────────────────────────────────
  const formatPhoneE164 = (raw: string): string => {
    const cleaned = raw.replace(/[\s\-(). ]/g, "");
    return cleaned.startsWith("+") ? cleaned : `${selectedCountry.dialCode}${cleaned}`;
  };

  const startResendCooldown = () => {
    setResendCooldown(60);
    const t = setInterval(() => {
      setResendCooldown((p) => { if (p <= 1) { clearInterval(t); return 0; } return p - 1; });
    }, 1000);
  };

  const startRateLimitWait = (seconds: number) => {
    setRateLimitWait(seconds);
    const t = setInterval(() => {
      setRateLimitWait((p) => { if (p <= 1) { clearInterval(t); return 0; } return p - 1; });
    }, 1000);
  };

  const handleSuccess = (user: AuthUserProfile, _expiresAt?: string) => {
    // Note : expires_at est déjà persisté par auth-service via consumeAuthEnvelope.
    // Hard navigation → force rechargement complet du navigateur
    // (MarketplaceHeaderClient ne fait checkAuth() qu'au mount).
    //
    // La redirection pro est décidée ICI, APRÈS login, à partir du profil
    // — le backend ne fuite plus le rôle avant authentification (H5).
    const roles = user.roles ?? [];
    if (roles.includes("seller") || roles.includes("partner")) {
      window.location.href = "https://pro.feredia.com";
    } else {
      window.location.href = safeRedirect;
    }
  };

  // ─── ÉTAPE 1 : Vérification numéro → envoi OTP ────────────
  // Le PIN n'existe plus : si le compte existe, on envoie l'OTP directement.
  const handlePhoneSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const phoneE164 = formatPhoneE164(phone);
    if (!phone.trim()) { setError(t("phoneRequired")); return; }
    if (rateLimitWait > 0) return;

    setLoading(true);
    try {
      const result = await checkPhone(phoneE164);

      if (!result.exists) {
        setStep("not-found");
        return;
      }

      const otpRes = await sendPhoneOtp(phoneE164);
      setOtpIdentifier(phoneE164);
      setOtpExpiresIn(otpRes.expires_in ?? 300);
      setStep("otp-verify");
      startResendCooldown();
    } catch (err) {
      // Trop de vérifications : on attend, on ne conclut jamais « pas de compte ».
      if (isApiError(err) && err.status === 429) {
        startRateLimitWait(err.details?.retryAfter ?? 60);
        return;
      }
      setError(getAuthErrorMessage(err, tErrors));
    } finally {
      setLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phone, selectedCountry, rateLimitWait, t, tErrors]);

  // ─── ÉTAPE 2 : Vérification OTP SMS → tokens ─────────────
  const handleVerifyOtp = useCallback(async (code: string) => {
    setError("");
    setLoading(true);
    try {
      const result = await verifyOtp({
        identifier: otpIdentifier,
        code,
        type: OTP_TYPE.LOGIN_VERIFICATION,
      });
      if (result.user) {
        // expires_at est posé par auth-service (consumeAuthEnvelope) après que
        // le BFF a confirmé que le cookie HttpOnly a bien été établi.
        handleSuccess(result.user, result.expires_at);
      }
    } catch (err) {
      setError(getAuthErrorMessage(err, tErrors));
      // Reset l'OtpInput : l'user doit re-saisir le code complet
      setOtpAttemptKey((k) => k + 1);
    } finally {
      setLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [otpIdentifier, safeRedirect, tErrors]);

  const handleResend = useCallback(async () => {
    if (resendCooldown > 0) return;
    setError("");
    try {
      const res = await sendPhoneOtp(otpIdentifier);
      setOtpExpiresIn(res.expires_in ?? 300);
      setSuccessMsg(tc("codeResent"));
      setTimeout(() => setSuccessMsg(""), 3000);
      startResendCooldown();
    } catch (err) {
      setError(getAuthErrorMessage(err, tErrors));
    }
  }, [otpIdentifier, resendCooldown, tc, tErrors]);

  // ─── Champ téléphone (réutilisé) ─────────────────────────
  const PhoneField = (
    <div className="space-y-1.5">
      <label htmlFor="login-phone" className="text-sm font-medium text-foreground">
        {tc("phoneLabel")}
      </label>
      <div className="flex items-center rounded-xl border border-border bg-background transition-all focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
        <div className="flex items-center border-r border-border pl-2 pr-1">
          <CountryCodeSelector countryCodes={mockCountryCodes} value={selectedCountry} onChange={setSelectedCountry} />
          <span className="text-xs text-muted-foreground pr-2 select-none">{selectedCountry.dialCode}</span>
        </div>
        <input
          id="login-phone"
          type="tel"
          value={phone}
          onChange={(e) => { setPhone(e.target.value); if (error) setError(""); }}
          placeholder="70 00 00 00"
          autoComplete="tel-national"
          className="h-12 flex-1 border-none bg-transparent pl-3 pr-4 text-sm outline-none placeholder:text-muted-foreground"
        />
      </div>
    </div>
  );

  // ══════════════════════════════════════════════════════════
  // RENDU PAR ÉTAPE
  // ══════════════════════════════════════════════════════════

  // ── Étape "not-found" — numéro inconnu ───────────────────
  if (step === "not-found") {
    return (
      <div className="page-enter space-y-6">
        <button type="button" onClick={() => { setStep("phone"); setError(""); }}
          className="text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          ← {tc("back")}
        </button>

        <div className="rounded-2xl border border-border bg-muted/30 p-6 text-center space-y-4">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
            <Phone className="h-8 w-8 text-primary" />
          </div>
          <div>
            <p className="font-semibold text-foreground">{t("notFound.title")}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {t.rich("notFound.text", { br: () => <br /> })}
            </p>
          </div>
          <Link
            href={`/register?phone=${encodeURIComponent(formatPhoneE164(phone))}${safeRedirect !== "/" ? `&redirect=${encodeURIComponent(safeRedirect)}` : ""}`}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary text-sm font-semibold text-white shadow-sm transition-all hover:bg-primary-dark active:scale-[0.97]"
          >
            {t("notFound.cta")} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="relative">
          <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-border" /></div>
          <div className="relative flex justify-center text-xs"><span className="bg-background px-4 text-muted-foreground">{tc("or")}</span></div>
        </div>
        <GoogleSignInButton onError={(msg) => setError(msg)} className="w-full" />
        {error && <p className="text-xs text-error text-center" role="alert">{error}</p>}
      </div>
    );
  }

  // ── Étape "otp-verify" — code SMS ────────────────────────
  if (step === "otp-verify") {
    return (
      <div className="page-enter space-y-6">
        <button type="button" onClick={() => { setStep("phone"); setError(""); setSuccessMsg(""); }}
          className="text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          ← {tc("back")}
        </button>

        <div>
          <h1 className="text-2xl font-bold text-foreground sm:text-3xl">{t("otp.title")}</h1>
          <div className="mt-3 rounded-xl border border-border bg-muted/50 px-4 py-3">
            <p className="text-sm text-muted-foreground">{tc("codeSentTo")}</p>
            <p className="mt-0.5 font-semibold text-foreground">{otpIdentifier}</p>
            {otpExpiresIn > 0 && (
              <p className="mt-1 text-xs text-muted-foreground">{t("otp.expiresIn", { minutes: Math.floor(otpExpiresIn / 60) })}</p>
            )}
          </div>
        </div>

        <div className="flex justify-start">
          {/* key change → React remonte OtpInput → cases vides (évite onComplete fantôme) */}
          <OtpInput
            key={otpAttemptKey}
            length={6}
            onChange={() => setError("")}
            onComplete={handleVerifyOtp}
            error={!!error}
            disabled={loading}
          />
        </div>

        {error      && <p className="text-xs text-error"   role="alert">{error}</p>}
        {successMsg && <p className="text-xs text-green-600" role="status">{successMsg}</p>}
        {loading    && <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /><span>{tc("verifying")}</span></div>}

        <p className="text-sm text-muted-foreground">
          {tc("notReceived")}{" "}
          <button type="button" onClick={handleResend} disabled={resendCooldown > 0}
            className="font-semibold text-primary hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {resendCooldown > 0 ? tc("resendIn", { seconds: resendCooldown }) : tc("resendCode")}
          </button>
        </p>
      </div>
    );
  }

  // ── Étape "phone" — saisie initiale du numéro ────────────
  return (
    <div className="page-enter space-y-6">

      <div>
        <h1 className="text-3xl font-bold text-foreground sm:text-4xl">{t("title")}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{t("subtitle")}</p>
      </div>

      <form onSubmit={handlePhoneSubmit} className="space-y-4" noValidate>
        {PhoneField}

        {error && <p className="text-xs text-error" role="alert">{error}</p>}

        {rateLimitWait > 0 && (
          <div className="rounded-xl border border-warning/30 bg-warning/10 px-4 py-3" role="alert">
            <p className="text-sm font-semibold text-foreground">{t("rateLimit.title")}</p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {t("rateLimit.text", {
                wait:
                  rateLimitWait >= 60
                    ? t("rateLimit.minutes", { minutes: Math.ceil(rateLimitWait / 60) })
                    : t("rateLimit.seconds", { seconds: rateLimitWait }),
              })}
            </p>
          </div>
        )}

        <button type="submit" id="login-phone-submit" disabled={loading || rateLimitWait > 0}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary text-sm font-semibold text-white shadow-sm transition-all hover:bg-primary-dark active:scale-[0.97] disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {loading ? (
            <><Loader2 className="h-4 w-4 animate-spin" /><span>{tc("verifying")}</span></>
          ) : (
            <><span>{tc("continue")}</span><ArrowRight className="h-4 w-4" /></>
          )}
        </button>
      </form>

      {/* ── Séparateur ──────────────────────────────────── */}
      <div className="relative">
        <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-border" /></div>
        <div className="relative flex justify-center text-xs"><span className="bg-background px-4 text-muted-foreground">{tc("or")}</span></div>
      </div>

      {/* ── Google ──────────────────────────────────────── */}
      <GoogleSignInButton onError={(msg) => setError(msg)} className="w-full" />

      {/* ── Inscription ──────────────────── */}
      <p className="text-center text-sm text-muted-foreground">
        {t("noAccount")}{" "}
        <Link href="/register" className="font-semibold text-primary hover:underline">
          {tc("createAccount")}
        </Link>
      </p>

      {/* ── Lien pro pour vendeurs ──────────────────────── */}
      <p className="text-center text-xs text-muted-foreground">
        {t("seller")}{" "}
        <a href="https://pro.feredia.com" className="inline-flex items-center gap-1 font-semibold text-primary hover:underline">
          {t("sellerLink")} <ExternalLink className="h-3 w-3" />
        </a>
      </p>
    </div>
  );
}

export { LoginPageClient };
