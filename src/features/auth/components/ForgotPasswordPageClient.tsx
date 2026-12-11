"use client";

import { useState, useCallback, useEffect } from "react";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Loader2,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Check,
  KeyRound,
} from "@/components/icons";
import { OtpInput } from "@/components/ui";
import { isApiError } from "@/lib/api/errors";
import { PASSWORD_MIN_LENGTH, passwordPolicyError } from "../models/password-policy";
import {
  forgotPassword,
  resetPassword,
  resendOtp,
  verifyOtp,
  OTP_TYPE,
  getAuthErrorMessage,
} from "../services/auth-service";

type ForgotStep = "email" | "otp" | "new-password" | "success";

const RESEND_DELAY_SECONDS = 60;

// Un compte ouvert avec un numéro de téléphone n'a pas de mot de passe : il se
// connecte avec le code reçu par SMS. La réinitialisation se fait par e-mail.
function ForgotPasswordPageClient() {
  const router = useRouter();
  const t = useTranslations("auth.forgotPassword");
  const tc = useTranslations("auth.common");
  const tErrors = useTranslations("auth.errors");
  const tPolicy = useTranslations("auth.passwordPolicy");

  // Step management
  const [step, setStep] = useState<ForgotStep>("email");
  const [emailValue, setEmailValue] = useState("");
  const [verifiedOtpCode, setVerifiedOtpCode] = useState("");

  // New password fields
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // UI state
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);
  const [successMessage, setSuccessMessage] = useState("");

  // Le délai entre deux e-mails est imposé par le serveur : le décompte part dès
  // le premier envoi et reprend la durée qu'il annonce en cas de refus.
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => setResendCooldown((seconds) => seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  // ─── Step 1: Envoyer l'email de réinitialisation ───────────
  const handleSendEmail = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setError("");

      if (!emailValue.trim()) { setError(t("email.required")); return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue)) { setError(t("email.invalid")); return; }
      setLoading(true);
      try {
        await forgotPassword(emailValue.trim());
        setStep("otp");
        setResendCooldown(RESEND_DELAY_SECONDS);
      } catch (err) {
        setError(getAuthErrorMessage(err, tErrors));
      } finally {
        setLoading(false);
      }
    },
    [emailValue, t, tErrors]
  );

  // ─── Étape 2 : Vérification OTP (côté serveur, type PASSWORD_RESET) ──
  const handleVerifyOtp = useCallback(
    async (code: string) => {
      setError("");
      setLoading(true);
      try {
        await verifyOtp({
          identifier: emailValue.trim(),
          code,
          type: OTP_TYPE.PASSWORD_RESET,
        });
        // Seulement si le serveur accepte le code
        setVerifiedOtpCode(code);
        setStep("new-password");
      } catch (err) {
        setError(getAuthErrorMessage(err, tErrors));
      } finally {
        setLoading(false);
      }
    },
    [emailValue, tErrors]
  );

  // ─── Step 3: Réinitialiser le mot de passe ─────────────────
  const handleResetPassword = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setError("");

      if (!newPassword) {
        setError(t("newPassword.required"));
        return;
      }
      const policyError = passwordPolicyError(newPassword);
      if (policyError) {
        setError(tPolicy(policyError, { min: PASSWORD_MIN_LENGTH }));
        return;
      }
      if (newPassword !== confirmPassword) {
        setError(t("newPassword.mismatch"));
        return;
      }

      setLoading(true);
      try {
        await resetPassword({
          email: emailValue.trim(),
          code: verifiedOtpCode,
          password: newPassword,
          password_confirmation: confirmPassword,
        });
        setStep("success");
      } catch (err) {
        const msg = getAuthErrorMessage(err, tErrors);
        // Si le code a expiré entre l'étape 2 et 3 (rare), retour à l'OTP
        // Le message vient du serveur, dans la langue de l'écran.
        if (/invalide|expiré|invalid|expired/i.test(msg)) {
          setStep("otp");
          setVerifiedOtpCode("");
          setError(t("otp.expired"));
        } else {
          setError(msg);
        }
      } finally {
        setLoading(false);
      }
    },
    [emailValue, verifiedOtpCode, newPassword, confirmPassword, t, tErrors, tPolicy]
  );

  // ─── Renvoyer l'OTP ────────────────────────────────────────
  const handleResend = useCallback(async () => {
    if (resendCooldown > 0) return;
    setError("");
    try {
      await resendOtp({
        identifier: emailValue.trim(),
        type: OTP_TYPE.PASSWORD_RESET,
      });
      setSuccessMessage(tc("codeResent"));
      setTimeout(() => setSuccessMessage(""), 3000);
      setResendCooldown(RESEND_DELAY_SECONDS);
    } catch (err) {
      if (isApiError(err) && err.status === 429) {
        setResendCooldown(Math.ceil(err.details?.retryAfter ?? RESEND_DELAY_SECONDS));
      }
      setError(getAuthErrorMessage(err, tErrors));
    }
  }, [emailValue, resendCooldown, tc, tErrors]);

  // ─── Étape Succès ──────────────────────────────────────────
  if (step === "success") {
    return (
      <div className="page-enter space-y-6 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-green-100">
          <Check className="h-8 w-8 text-green-600" />
        </div>
        <h1 className="text-2xl font-bold text-foreground">
          {t("success.title")}
        </h1>
        <p className="text-sm text-muted-foreground">
          {t("success.text")}
        </p>
        <button
          type="button"
          onClick={() => router.push("/login")}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary text-sm font-semibold text-white shadow-sm transition-all hover:bg-primary-dark active:scale-[0.97]"
        >
          <span>{tc("signIn")}</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    );
  }

  // ─── Étape : Nouveau mot de passe ──────────────────────────
  if (step === "new-password") {
    return (
      <div className="page-enter space-y-6">
        <button
          type="button"
          onClick={() => setStep("otp")}
          aria-label={tc("back")}
          className="inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground rounded-lg p-1"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>

        <div>
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
            <Lock className="h-7 w-7 text-primary" />
          </div>
          <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
            {t("newPassword.title")}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {t("newPassword.intro")}
          </p>
        </div>

        <form onSubmit={handleResetPassword} className="space-y-4" noValidate>
          {/* New Password */}
          <div className="space-y-1.5">
            <label htmlFor="new-password" className="text-sm font-medium text-foreground">
              {t("newPassword.label")}
            </label>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                id="new-password"
                type={showPassword ? "text" : "password"}
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  setError("");
                }}
                placeholder="••••••••"
                autoComplete="new-password"
                className="h-12 w-full rounded-xl border border-border bg-background pl-11 pr-12 text-sm transition-all focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                aria-label={showPassword ? t("newPassword.hide") : t("newPassword.show")}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {newPassword && (
              <div className="flex gap-1 mt-1">
                {[
                  newPassword.length >= 8,
                  /[A-Z]/.test(newPassword),
                  /[a-z]/.test(newPassword),
                  /\d/.test(newPassword),
                  /[^A-Za-z0-9]/.test(newPassword),
                ].map((ok, i) => (
                  <div
                    key={i}
                    className={`h-1 flex-1 rounded-full transition-colors ${
                      ok ? "bg-green-500" : "bg-border"
                    }`}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Confirm Password */}
          <div className="space-y-1.5">
            <label htmlFor="confirm-new-password" className="text-sm font-medium text-foreground">
              {t("newPassword.confirmLabel")}
            </label>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                id="confirm-new-password"
                type={showConfirmPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  setError("");
                }}
                placeholder="••••••••"
                autoComplete="new-password"
                className="h-12 w-full rounded-xl border border-border bg-background pl-11 pr-12 text-sm transition-all focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                aria-label={showConfirmPassword ? t("newPassword.hide") : t("newPassword.show")}
              >
                {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {error && (
            <p className="text-xs text-error" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary text-sm font-semibold text-white shadow-sm transition-all hover:bg-primary-dark active:scale-[0.97] disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>{t("newPassword.submitting")}</span>
              </>
            ) : (
              <>
                <span>{t("newPassword.submit")}</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>
      </div>
    );
  }

  // ─── Étape OTP ─────────────────────────────────────────────
  if (step === "otp") {
    return (
      <div className="page-enter space-y-6">
        <button
          type="button"
          onClick={() => setStep("email")}
          aria-label={tc("back")}
          className="inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground rounded-lg p-1"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>

        <div>
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
            <KeyRound className="h-7 w-7 text-primary" />
          </div>
          <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
            {t("otp.title")}
          </h1>
          <div className="mt-3 rounded-xl border border-border bg-muted/50 px-4 py-3">
            <p className="text-sm text-muted-foreground">
              {t("otp.sentTo")}
            </p>
            <p className="mt-0.5 text-sm font-semibold text-foreground">
              {emailValue.trim()}
            </p>
          </div>
        </div>

        <div className="mt-8 flex justify-start">
          <OtpInput
            length={6}
            onChange={() => setError("")}
            onComplete={handleVerifyOtp}
            error={!!error}
            disabled={loading}
          />
        </div>

        {/* Loading pendant vérification OTP */}
        {loading && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>{t("otp.verifying")}</span>
          </div>
        )}

        {error && (
          <p className="text-xs text-error" role="alert">
            {error}
          </p>
        )}

        {successMessage && (
          <p className="text-xs text-green-600" role="status">
            {successMessage}
          </p>
        )}

        <p className="text-sm text-muted-foreground">
          {tc("notReceived")}{" "}
          <button
            type="button"
            onClick={handleResend}
            disabled={resendCooldown > 0}
            className="font-semibold text-primary hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {resendCooldown > 0 ? tc("resendIn", { seconds: resendCooldown }) : tc("resendCode")}
          </button>
        </p>
      </div>
    );
  }

  // ─── Étape Email ───────────────────────────────────────────
  return (
    <div className="page-enter space-y-6">
      <Link
        href="/login"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground rounded-lg p-1"
      >
        <ArrowLeft className="h-5 w-5" />
        <span>{tc("back")}</span>
      </Link>

      <div>
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
          <Mail className="h-7 w-7 text-primary" />
        </div>
        <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
          {t("email.title")}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {t("email.intro")}
        </p>
      </div>

      <div className="rounded-xl border border-border bg-muted/30 px-4 py-3">
        <p className="text-sm text-muted-foreground">
          {t("email.phoneNotice")}{" "}
          <Link href="/login" className="font-semibold text-primary hover:underline">
            {t("email.phoneLink")}
          </Link>
        </p>
      </div>

      <form onSubmit={handleSendEmail} className="space-y-5" noValidate>
        <div className="space-y-1.5">
          <label htmlFor="forgot-email" className="text-sm font-medium text-foreground">
            {t("email.label")}
          </label>
          <div className="relative">
            <Mail className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              id="forgot-email"
              type="email"
              value={emailValue}
              onChange={(e) => { setEmailValue(e.target.value); setError(""); }}
              placeholder={t("email.placeholder")}
              autoComplete="email"
              autoFocus
              className="h-12 w-full rounded-xl border border-border bg-background pl-11 pr-4 text-sm transition-all focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
            />
          </div>
        </div>

        {error && (
          <p className="text-xs text-error" role="alert">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary text-sm font-semibold text-white shadow-sm transition-all hover:bg-primary-dark active:scale-[0.97] disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {loading ? (
            <><Loader2 className="h-4 w-4 animate-spin" /><span>{t("email.sending")}</span></>
          ) : (
            <><span>{t("email.submit")}</span><ArrowRight className="h-4 w-4" /></>
          )}
        </button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        {t("email.remember")}{" "}
        <Link href="/login" className="font-semibold text-primary hover:underline">
          {tc("signIn")}
        </Link>
      </p>
    </div>
  );
}

export { ForgotPasswordPageClient };
