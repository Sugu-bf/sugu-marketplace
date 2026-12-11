"use client";

import { useState, useCallback } from "react";
import {
  Trash2,
  Download,
  AlertTriangle,
  Loader2,
  CheckCircle,
} from "@/components/icons";
import { useLocale, useTranslations } from "next-intl";
import { Button, Input, Modal, OtpInput } from "@/components/ui";
import { getPathname } from "@/i18n/navigation";
import { deleteAccount, exportAccountData, sendAccountDeletionCode } from "@/features/account";
import { clearAuthTokenCookie } from "@/features/auth/services/auth-service";
import { resetClientSession } from "@/lib/session/reset-client-session";

interface DataPrivacyCardProps {
  /**
   * False for an account that signs in by SMS code or Google: the deletion is
   * then confirmed by a code sent to it, not by a password it does not have.
   */
  hasPassword: boolean;
}

/**
 * Data & Privacy section — delete account + export data.
 * Client component — handles modals and API calls.
 */
function DataPrivacyCard({ hasPassword }: DataPrivacyCardProps) {
  const t = useTranslations("account.dataPrivacy");
  const tc = useTranslations("account.common");
  const locale = useLocale();
  // ── Export data state ──
  const [exporting, setExporting] = useState(false);
  const [exportDone, setExportDone] = useState(false);

  // ── Delete account state ──
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  // Account without a password: where the confirmation code was sent.
  const [codeSentTo, setCodeSentTo] = useState<string | null>(null);
  const [codeAttempt, setCodeAttempt] = useState(0);

  // ── Export data ──
  const handleExport = useCallback(async () => {
    try {
      setExporting(true);
      const data = await exportAccountData();

      // Create a downloadable JSON file
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = t("exportFileName", { date: new Date().toISOString().split("T")[0] });
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setExportDone(true);
      setTimeout(() => setExportDone(false), 3000);
    } catch (err) {
      console.error("Data export failed:", err);
    } finally {
      setExporting(false);
    }
  }, [t]);

  // ── Delete account ──
  const openDeleteModal = () => {
    setDeletePassword("");
    setDeleteError(null);
    setCodeSentTo(null);
    setShowDeleteModal(true);
  };

  const deleteWith = async (confirmation: { password: string } | { code: string }) => {
    setDeleteError(null);
    try {
      setDeleting(true);
      await deleteAccount(confirmation);
      // The account is gone: drop its session cookie and every trace it left
      // in this browser, then start over from home.
      await clearAuthTokenCookie();
      await resetClientSession(getPathname({ href: "/", locale }));
    } catch (err) {
      setDeleteError(
        (err as Error)?.message ?? t("errors.deleteFailed")
      );
      setCodeAttempt((n) => n + 1);
      setDeleting(false);
    }
  };

  const handleDelete = async () => {
    if (!deletePassword) {
      setDeleteError(t("errors.passwordRequired"));
      return;
    }
    await deleteWith({ password: deletePassword });
  };

  const handleSendCode = async () => {
    setDeleteError(null);
    try {
      setDeleting(true);
      const sent = await sendAccountDeletionCode();
      setCodeSentTo(sent.destination ?? (sent.channel === "email" ? t("yourEmail") : t("yourNumber")));
    } catch (err) {
      setDeleteError((err as Error)?.message ?? t("errors.codeFailed"));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <div className="rounded-2xl border border-border/80 bg-white shadow-sm p-5 sm:p-6">
        <h2 className="text-base font-bold text-foreground mb-4">
          {t("title")}
        </h2>
        <div className="space-y-3">
          {/* Export data */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl bg-muted/30 border border-border-light">
            <div className="flex items-center gap-3">
              <Download size={16} className="text-muted-foreground" />
              <div>
                <p className="text-sm font-medium text-foreground">
                  {t("export")}
                </p>
                <p className="text-xs text-muted-foreground">
                  {t("exportDescription")}
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleExport}
              disabled={exporting}
            >
              {exporting ? (
                <>
                  <Loader2 size={14} className="animate-spin" /> {t("exporting")}
                </>
              ) : exportDone ? (
                <>
                  <CheckCircle size={14} className="text-success" /> {t("exported")}
                </>
              ) : (
                <>
                  <Download size={14} /> {t("exportButton")}
                </>
              )}
            </Button>
          </div>

          {/* Delete account */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl border-2 border-error/20 bg-error/5">
            <div className="flex items-center gap-3">
              <AlertTriangle size={16} className="text-error" />
              <div>
                <p className="text-sm font-medium text-error">
                  {t("delete")}
                </p>
                <p className="text-xs text-muted-foreground">
                  {t("deleteDescription")}
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="border-error text-error hover:bg-error/10"
              onClick={openDeleteModal}
            >
              <Trash2 size={14} /> {tc("delete")}
            </Button>
          </div>
        </div>
      </div>

      {/* Delete Account Confirmation Modal */}
      <Modal
        open={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        title={t("delete")}
        size="md"
      >
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-error/10 border border-error/20">
            <div className="flex items-start gap-3">
              <AlertTriangle size={20} className="text-error flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-error">
                  {t("warningTitle")}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {t("warningBody")}
                </p>
              </div>
            </div>
          </div>

          {hasPassword ? (
            <>
              <p className="text-sm text-muted-foreground">
                {t("passwordPrompt")}
              </p>

              <Input
                label={t("password")}
                type="password"
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                placeholder={t("passwordPlaceholder")}
                disabled={deleting}
              />
            </>
          ) : codeSentTo ? (
            <>
              <p className="text-sm text-muted-foreground">
                {t.rich("codePrompt", {
                  destination: codeSentTo,
                  strong: (chunks) => <span className="font-semibold text-foreground">{chunks}</span>,
                })}
              </p>
              <OtpInput
                key={codeAttempt}
                length={6}
                onComplete={(code) => void deleteWith({ code })}
                error={!!deleteError}
                disabled={deleting}
              />
            </>
          ) : (
            <p className="text-sm text-muted-foreground">
              {t("noPassword")}
            </p>
          )}

          {deleteError && (
            <div className="p-3 rounded-lg bg-error/10 border border-error/20">
              <p className="text-sm text-error">{deleteError}</p>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <Button
              variant="outline"
              size="md"
              onClick={() => setShowDeleteModal(false)}
              disabled={deleting}
            >
              {tc("cancel")}
            </Button>
            {!hasPassword && !codeSentTo && (
              <Button
                variant="primary"
                size="md"
                onClick={handleSendCode}
                disabled={deleting}
                className="bg-error hover:bg-error/90 border-error"
              >
                {deleting ? <Loader2 size={14} className="animate-spin" /> : null}
                {tc("receiveCode")}
              </Button>
            )}
            {hasPassword && (
              <Button
                variant="primary"
                size="md"
                onClick={handleDelete}
                disabled={deleting || !deletePassword}
                className="bg-error hover:bg-error/90 border-error"
              >
                {deleting ? (
                  <>
                    <Loader2 size={14} className="animate-spin" /> {tc("deleting")}
                  </>
                ) : (
                  <>
                    <Trash2 size={14} /> {t("deleteForever")}
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      </Modal>
    </>
  );
}

export { DataPrivacyCard };
