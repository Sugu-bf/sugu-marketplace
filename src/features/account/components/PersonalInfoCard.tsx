"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { CheckCircle2, Pencil, Loader2, Smartphone } from "@/components/icons";
import { Button, Input, Modal, OtpInput } from "@/components/ui";
import {
  updateProfile,
  sendPhoneChangeCode,
  confirmPhoneChange,
  sendCurrentPhoneCode,
  confirmCurrentPhone,
} from "@/features/account";
import type { UserProfile } from "@/features/account";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { formatDate } from "@/i18n/format";
import { isApiError } from "@/lib/api/errors";

interface PersonalInfoCardProps {
  profile: UserProfile;
  className?: string;
}

/**
 * Personal info card — displays profile info with edit modal.
 * Client component — handles profile editing via the real API.
 */
function PersonalInfoCard({ profile, className }: PersonalInfoCardProps) {
  const t = useTranslations("account.personalInfo");
  const tc = useTranslations("account.common");
  const locale = useLocale();
  const router = useRouter();
  const [showEdit, setShowEdit] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState(profile.name);
  const [showPhoneChange, setShowPhoneChange] = useState(false);

  const handleSave = async () => {
    setError(null);

    if (!name.trim()) {
      setError(t("errors.nameRequired"));
      return;
    }

    try {
      setSaving(true);
      await updateProfile({ name: name.trim() });
      setShowEdit(false);
      router.refresh(); // Refresh server component data
    } catch (err) {
      setError(
        (err as Error)?.message ?? t("errors.updateFailed")
      );
    } finally {
      setSaving(false);
    }
  };

  const openEdit = () => {
    setName(profile.name);
    setError(null);
    setShowEdit(true);
  };

  return (
    <>
      <div
        className={cn(
          "rounded-2xl border border-border/80 bg-white shadow-sm p-5 sm:p-6",
          className
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-base font-bold text-foreground">
            {t("title")}
          </h2>
          <Button variant="outline" size="sm" onClick={openEdit}>
            <Pencil size={14} /> {tc("edit")}
          </Button>
        </div>

        {/* 2-column grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <InfoField label={t("fullName")} value={profile.name} />
          <InfoField
            label={t("email")}
            value={profile.email ?? "—"}
            badge={
              profile.emailVerified ? (
                <span className="inline-flex items-center gap-1 ml-2 text-[10px] font-semibold text-success">
                  <CheckCircle2 size={12} />
                  {tc("verified")}
                </span>
              ) : null
            }
          />
          <div className="space-y-1">
            <InfoField
              label={t("phone")}
              value={profile.phoneE164 ?? "—"}
              badge={
                profile.phoneVerified ? (
                  <span className="inline-flex items-center gap-1 ml-2 text-[10px] font-semibold text-success">
                    <CheckCircle2 size={12} />
                    {tc("verified")}
                  </span>
                ) : null
              }
            />
            <button
              type="button"
              onClick={() => setShowPhoneChange(true)}
              className="text-xs font-semibold text-primary hover:underline"
            >
              {profile.phoneE164 ? t("changePhone") : t("addPhone")}
            </button>
          </div>
          <InfoField
            label={t("memberSince")}
            value={formatDate(profile.createdAt, { locale }, { month: "long", year: "numeric" })}
          />
        </div>
      </div>

      {/* Edit Profile Modal */}
      <Modal
        open={showEdit}
        onClose={() => setShowEdit(false)}
        title={t("editTitle")}
        size="md"
      >
        <div className="space-y-4">
          <Input
            label={t("fullName")}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t("fullNamePlaceholder")}
            disabled={saving}
          />
          <Input
            label={t("email")}
            value={profile.email ?? ""}
            disabled
            hint={t("emailHint")}
          />

          {error && (
            <div className="p-3 rounded-lg bg-error/10 border border-error/20">
              <p className="text-sm text-error">{error}</p>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <Button
              variant="outline"
              size="md"
              onClick={() => setShowEdit(false)}
              disabled={saving}
            >
              {tc("cancel")}
            </Button>
            <Button
              variant="primary"
              size="md"
              onClick={handleSave}
              disabled={saving}
            >
              {saving ? (
                <>
                  <Loader2 size={14} className="animate-spin" /> {tc("saving")}
                </>
              ) : (
                tc("save")
              )}
            </Button>
          </div>
        </div>
      </Modal>

      <PhoneChangeModal
        currentPhone={profile.phoneVerified ? profile.phoneE164 : null}
        open={showPhoneChange}
        onClose={() => setShowPhoneChange(false)}
        onChanged={() => {
          setShowPhoneChange(false);
          router.refresh();
        }}
      />
    </>
  );
}

// ─── Phone change (code sent to the new number) ─────────────

function PhoneChangeModal({
  open,
  currentPhone,
  onClose,
  onChanged,
}: {
  open: boolean;
  /** The verified number in use: its holder confirms a code first, as in the app. */
  currentPhone: string | null;
  onClose: () => void;
  onChanged: () => void;
}) {
  const t = useTranslations("account.phoneChange");
  const tc = useTranslations("account.common");
  const firstStep = currentPhone ? "current" : "number";
  const [step, setStep] = useState<"current" | "currentCode" | "number" | "code">(firstStep);
  const [phone, setPhone] = useState("");
  const [proof, setProof] = useState<string | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const close = () => {
    setStep(firstStep);
    setPhone("");
    setProof(undefined);
    setError(null);
    onClose();
  };

  // A number someone else could use is not replaced on the strength of a session
  // alone: the code sent to it comes first, then the new number.
  const sendCurrentCode = async () => {
    setError(null);
    try {
      setBusy(true);
      await sendCurrentPhoneCode();
      setStep("currentCode");
    } catch (err) {
      setError(messageOf(err, t("errors.sendFailed")));
    } finally {
      setBusy(false);
    }
  };

  const confirmCurrent = async (code: string) => {
    setError(null);
    try {
      setBusy(true);
      setProof(await confirmCurrentPhone(code));
      setStep("number");
    } catch (err) {
      setError(messageOf(err, t("errors.currentFailed")));
      setAttempt((n) => n + 1);
    } finally {
      setBusy(false);
    }
  };

  const messageOf = (err: unknown, fallback: string): string => {
    if (isApiError(err)) {
      const fieldError = err.details?.errors?.phone_e164?.[0];
      return fieldError ?? err.message;
    }
    return fallback;
  };

  const sendCode = async () => {
    setError(null);
    const phoneE164 = phone.replace(/[\s\-(). ]/g, "");
    if (!/^\+[1-9]\d{7,14}$/.test(phoneE164)) {
      setError(t("errors.invalidFormat"));
      return;
    }
    try {
      setBusy(true);
      await sendPhoneChangeCode(phoneE164, proof);
      setPhone(phoneE164);
      setStep("code");
    } catch (err) {
      setError(messageOf(err, t("errors.sendFailed")));
    } finally {
      setBusy(false);
    }
  };

  const confirm = async (code: string) => {
    setError(null);
    try {
      setBusy(true);
      await confirmPhoneChange(phone, code, proof);
      setStep(firstStep);
      setPhone("");
      setProof(undefined);
      onChanged();
    } catch (err) {
      setError(messageOf(err, t("errors.changeFailed")));
      setAttempt((n) => n + 1);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={close} title={t("title")} size="md">
      <div className="space-y-4">
        {step === "current" || step === "currentCode" ? (
          <>
            <div className="flex items-start gap-3 rounded-xl border border-border bg-muted/50 px-4 py-3">
              <Smartphone size={16} className="mt-0.5 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                {t.rich(step === "current" ? "currentIntro" : "currentCodeSentTo", {
                  phone: currentPhone ?? "",
                  strong: (chunks) => <span className="font-semibold text-foreground">{chunks}</span>,
                })}
              </p>
            </div>
            {step === "currentCode" && (
              <OtpInput key={`current-${attempt}`} length={6} onComplete={confirmCurrent} error={!!error} disabled={busy} />
            )}
          </>
        ) : step === "number" ? (
          <>
            <p className="text-sm text-muted-foreground">
              {t("intro")}
            </p>
            <Input
              label={t("newNumber")}
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+22670000000"
              hint={t("hint")}
              disabled={busy}
            />
          </>
        ) : (
          <>
            <div className="flex items-start gap-3 rounded-xl border border-border bg-muted/50 px-4 py-3">
              <Smartphone size={16} className="mt-0.5 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                {t.rich("codeSentTo", {
                  phone,
                  strong: (chunks) => <span className="font-semibold text-foreground">{chunks}</span>,
                })}
              </p>
            </div>
            <OtpInput key={attempt} length={6} onComplete={confirm} error={!!error} disabled={busy} />
          </>
        )}

        {error && (
          <div className="p-3 rounded-lg bg-error/10 border border-error/20" role="alert">
            <p className="text-sm text-error">{error}</p>
          </div>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <Button variant="outline" size="md" onClick={close} disabled={busy}>
            {tc("cancel")}
          </Button>
          {step === "current" && (
            <Button variant="primary" size="md" onClick={sendCurrentCode} disabled={busy}>
              {busy ? (
                <>
                  <Loader2 size={14} className="animate-spin" /> {t("sending")}
                </>
              ) : (
                tc("receiveCode")
              )}
            </Button>
          )}
          {step === "number" && (
            <Button variant="primary" size="md" onClick={sendCode} disabled={busy}>
              {busy ? (
                <>
                  <Loader2 size={14} className="animate-spin" /> {t("sending")}
                </>
              ) : (
                tc("receiveCode")
              )}
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}

// ─── Helper ──────────────────────────────────────────────────

function InfoField({
  label,
  value,
  badge,
}: {
  label: string;
  value: string;
  badge?: React.ReactNode;
}) {
  return (
    <div className="space-y-1">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <div className="flex items-center">
        <p className="text-sm font-medium text-foreground bg-muted/50 rounded-lg px-3 py-2 w-full">
          {value}
        </p>
        {badge}
      </div>
    </div>
  );
}

export { PersonalInfoCard };
