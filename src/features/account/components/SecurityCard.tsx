"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { Lock, Shield, Eye, EyeOff, Loader2 } from "@/components/icons";
import { Button, Badge, Input, Modal } from "@/components/ui";
import { changePassword } from "@/features/account";
import type { SecurityInfo } from "@/features/account";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { PASSWORD_MIN_LENGTH } from "@/features/auth/models/password-policy";

interface SecurityCardProps {
  security: SecurityInfo;
  className?: string;
}

type PasswordAge =
  | { key: "never" | "today" | "yesterday" }
  | { key: "days" | "months" | "years"; count: number };

/** How long ago the password was changed (translated by the card). */
function passwordAge(isoDate: string | null, now: number = Date.now()): PasswordAge {
  if (!isoDate) return { key: "never" };
  const diffDays = Math.floor((now - new Date(isoDate).getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 1) return { key: "today" };
  if (diffDays === 1) return { key: "yesterday" };
  if (diffDays < 30) return { key: "days", count: diffDays };
  const diffMonths = Math.floor(diffDays / 30);
  if (diffMonths < 12) return { key: "months", count: diffMonths };
  return { key: "years", count: Math.floor(diffMonths / 12) };
}

/**
 * The password policy of the backend (same rules as
 * `passwordPolicyError` in features/auth), as keys of this card.
 */
function passwordPolicyKey(password: string): "tooShort" | "needsLetter" | "needsDigit" | null {
  if (password.length < PASSWORD_MIN_LENGTH) return "tooShort";
  if (!/\p{L}/u.test(password)) return "needsLetter";
  if (!/\p{N}/u.test(password)) return "needsDigit";
  return null;
}

/**
 * Security card — password change + 2FA status.
 * Client component — handles password change via real API.
 */
function SecurityCard({ security, className }: SecurityCardProps) {
  const t = useTranslations("account.security");
  const tc = useTranslations("account.common");
  const router = useRouter();

  // ── Password change modal state ──
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);

  const openPasswordModal = () => {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setPasswordError(null);
    setPasswordSuccess(false);
    setShowPasswordModal(true);
  };

  const handleChangePassword = async () => {
    setPasswordError(null);

    if (!currentPassword) {
      setPasswordError(t("errors.currentRequired"));
      return;
    }
    const policyError = passwordPolicyKey(newPassword);
    if (policyError) {
      setPasswordError(t(`errors.${policyError}`, { min: PASSWORD_MIN_LENGTH }));
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError(t("errors.mismatch"));
      return;
    }

    try {
      setChangingPassword(true);
      await changePassword({
        current_password: currentPassword,
        password: newPassword,
        password_confirmation: confirmPassword,
      });
      setPasswordSuccess(true);
      // Auto-close after success
      setTimeout(() => {
        setShowPasswordModal(false);
        router.refresh();
      }, 1500);
    } catch (err) {
      setPasswordError(
        (err as Error)?.message ?? t("errors.changeFailed")
      );
    } finally {
      setChangingPassword(false);
    }
  };

  const age = passwordAge(security.passwordUpdatedAt);
  const lastChanged = "count" in age ? t(`passwordAge.${age.key}`, { count: age.count }) : t(`passwordAge.${age.key}`);

  return (
    <>
      <div
        className={cn(
          "rounded-2xl border border-border/80 bg-white shadow-sm p-5 sm:p-6",
          className
        )}
      >
        {/* Header */}
        <div className="flex items-center gap-2 mb-5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary-50">
            <Lock size={14} className="text-primary" />
          </div>
          <h2 className="text-base font-bold text-foreground">{t("title")}</h2>
        </div>

        <div className="space-y-4">
          {/* Password */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl bg-muted/30 border border-border-light">
            <div className="flex items-center gap-3">
              <Lock
                size={16}
                className="text-muted-foreground flex-shrink-0"
              />
              <div>
                <p className="text-sm font-medium text-foreground">
                  {t("password")}
                </p>
                <p className="text-xs text-muted-foreground">
                  {security.hasPassword
                    ? t("lastChanged", { when: lastChanged })
                    : t("noPassword")}
                </p>
              </div>
            </div>
            {security.hasPassword && (
              <Button variant="primary" size="sm" onClick={openPasswordModal}>
                {tc("edit")}
              </Button>
            )}
          </div>

          {/* 2FA */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl bg-muted/30 border border-border-light">
            <div className="flex items-center gap-3">
              <Shield
                size={16}
                className="text-muted-foreground flex-shrink-0"
              />
              <div>
                <p className="text-sm font-medium text-foreground">
                  {t("twoFactor")}
                </p>
                <div className="flex items-center gap-2 mt-0.5">
                  {security.twoFactorEnabled ? (
                    <Badge variant="success" size="xs" pill>
                      {t("enabled")}
                    </Badge>
                  ) : (
                    <Badge variant="danger" size="xs" pill>
                      {t("disabled")}
                    </Badge>
                  )}
                </div>
              </div>
            </div>
            <Button
              variant={security.twoFactorEnabled ? "outline" : "primary"}
              size="sm"
              disabled
              title={t("comingSoon")}
            >
              {security.twoFactorEnabled ? t("disable") : t("enable")}
            </Button>
          </div>
        </div>
      </div>

      {/* Password Change Modal */}
      <Modal
        open={showPasswordModal}
        onClose={() => setShowPasswordModal(false)}
        title={t("changeTitle")}
        size="md"
      >
        {passwordSuccess ? (
          <div className="text-center py-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-50 text-success mx-auto mb-3">
              <Lock size={24} />
            </div>
            <p className="text-sm font-semibold text-foreground">
              {t("changed")}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Current Password */}
            <div className="relative">
              <Input
                label={t("currentPassword")}
                type={showCurrentPw ? "text" : "password"}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder={t("currentPasswordPlaceholder")}
                disabled={changingPassword}
              />
              <button
                type="button"
                onClick={() => setShowCurrentPw(!showCurrentPw)}
                className="absolute right-3 top-[34px] text-muted-foreground hover:text-foreground transition-colors"
                aria-label={showCurrentPw ? tc("hide") : tc("show")}
              >
                {showCurrentPw ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>

            {/* New Password */}
            <div className="relative">
              <Input
                label={t("newPassword")}
                type={showNewPw ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder={t("newPasswordPlaceholder")}
                hint={t("newPasswordHint")}
                disabled={changingPassword}
              />
              <button
                type="button"
                onClick={() => setShowNewPw(!showNewPw)}
                className="absolute right-3 top-[34px] text-muted-foreground hover:text-foreground transition-colors"
                aria-label={showNewPw ? tc("hide") : tc("show")}
              >
                {showNewPw ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>

            {/* Confirm Password */}
            <Input
              label={t("confirmPassword")}
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder={t("confirmPasswordPlaceholder")}
              disabled={changingPassword}
              error={
                confirmPassword && newPassword !== confirmPassword
                  ? t("mismatchInline")
                  : undefined
              }
            />

            {passwordError && (
              <div className="p-3 rounded-lg bg-error/10 border border-error/20">
                <p className="text-sm text-error">{passwordError}</p>
              </div>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <Button
                variant="outline"
                size="md"
                onClick={() => setShowPasswordModal(false)}
                disabled={changingPassword}
              >
                {tc("cancel")}
              </Button>
              <Button
                variant="primary"
                size="md"
                onClick={handleChangePassword}
                disabled={
                  changingPassword ||
                  !currentPassword ||
                  !newPassword ||
                  !confirmPassword
                }
              >
                {changingPassword ? (
                  <>
                    <Loader2 size={14} className="animate-spin" /> {t("changing")}
                  </>
                ) : (
                  t("submit")
                )}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}

export { SecurityCard };
