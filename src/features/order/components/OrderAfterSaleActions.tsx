"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { CheckCircle2, Loader2, PackageX, Undo2 } from "@/components/icons";
import { cn } from "@/lib/utils";
import { isApiError } from "@/lib/api";
import { Button, Modal, QuantitySelector, Textarea } from "@/components/ui";
import { cancelOrder, requestOrderReturn } from "../queries/order-queries";
import type { OrderReturnInput } from "../queries/order-queries";
import type { OrderItem } from "../models/order";

// ─── Errors ───────────────────────────────────────────────────

type AfterSaleT = ReturnType<typeof useTranslations<"orders.afterSale">>;

/**
 * What the buyer is told when the request fails. A refusal of the backend
 * (422) carries its reason in the buyer's words (« déjà prise en charge par
 * un livreur », « délai de retour dépassé »): it is shown. Anything else gets
 * the page's message (`fallback`: "cancel" or "return").
 */
function actionError(err: unknown, fallback: "cancel" | "return", t: AfterSaleT): string {
  if (isApiError(err)) {
    if (err.code === "NETWORK_ERROR" || err.code === "TIMEOUT") return t("errors.network");
    if (err.code === "RATE_LIMITED") return t("errors.tooMany");
    if (err.status === 422 && err.message.trim() !== "") return err.message;
  }
  return t(`errors.${fallback}`);
}

// ─── Return reasons ───────────────────────────────────────────

/** `label`: a key of `orders.afterSale.reasons`. */
const RETURN_REASONS = [
  { code: "damaged", label: "damaged" },
  { code: "wrong_item", label: "wrongItem" },
  { code: "not_as_described", label: "notAsDescribed" },
  { code: "missing_parts", label: "missingParts" },
  { code: "other", label: "other" },
] as const;

// ─── Component ────────────────────────────────────────────────

interface OrderAfterSaleActionsProps {
  orderId: string;
  items: OrderItem[];
  /** The backend allows the buyer to cancel the order now. */
  canCancel: boolean;
  /** The backend allows the buyer to ask for a return now. */
  canRequestReturn: boolean;
  /** Called once a cancellation or a return request went through. */
  onChanged?: () => void;
}

/**
 * What the buyer can still do with the order: cancel it before a courier
 * picks it up, or ask for a return once delivered. Only what the backend
 * allows is offered; it decides again on submission.
 */
export function OrderAfterSaleActions({
  orderId,
  items,
  canCancel,
  canRequestReturn,
  onChanged,
}: OrderAfterSaleActionsProps) {
  const t = useTranslations("orders.afterSale");
  const [dialog, setDialog] = useState<"cancel" | "return" | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const finish = (message: string) => {
    setDialog(null);
    setDone(message);
    // Everything the page read of this order (delivery code included) is read again.
    void queryClient.invalidateQueries({ queryKey: ["order", orderId] });
    onChanged?.();
  };

  if (done) {
    return (
      <div
        className="flex items-start gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700"
        role="status"
      >
        <CheckCircle2 size={16} className="mt-0.5 flex-shrink-0" aria-hidden="true" />
        <span>{done}</span>
      </div>
    );
  }

  const returnableItems = items.filter((item) => item.quantity > 0);
  const showReturn = canRequestReturn && returnableItems.length > 0;
  if (!canCancel && !showReturn) return null;

  return (
    <div className="space-y-2">
      {canCancel && (
        <Button
          type="button"
          variant="outline"
          size="md"
          fullWidth
          className="text-xs"
          onClick={() => setDialog("cancel")}
        >
          <PackageX size={14} aria-hidden="true" />
          {t("cancelOrder")}
        </Button>
      )}
      {showReturn && (
        <Button
          type="button"
          variant="outline"
          size="md"
          fullWidth
          className="text-xs"
          onClick={() => setDialog("return")}
        >
          <Undo2 size={14} aria-hidden="true" />
          {t("requestReturn")}
        </Button>
      )}

      {dialog === "cancel" && (
        <CancelOrderDialog
          orderId={orderId}
          onClose={() => setDialog(null)}
          onDone={() => finish(t("cancelled"))}
        />
      )}
      {dialog === "return" && (
        <ReturnRequestDialog
          orderId={orderId}
          items={returnableItems}
          onClose={() => setDialog(null)}
          onDone={() => finish(t("returnSent"))}
        />
      )}
    </div>
  );
}

// ─── Cancel ───────────────────────────────────────────────────

function CancelOrderDialog({
  orderId,
  onClose,
  onDone,
}: {
  orderId: string;
  onClose: () => void;
  onDone: () => void;
}) {
  const t = useTranslations("orders.afterSale");
  const [reason, setReason] = useState("");
  const mutation = useMutation({
    mutationFn: () => cancelOrder(orderId, reason),
    onSuccess: onDone,
  });
  const busy = mutation.isPending;

  return (
    <Modal open onClose={busy ? () => undefined : onClose} title={t("cancelOrder")} size="md">
      <div className="space-y-4">
        <p className="text-sm text-foreground/80">{t("cancelDialog.body")}</p>
        <Textarea
          id="cancel-order-reason"
          label={t("cancelDialog.reasonLabel")}
          value={reason}
          maxLength={500}
          rows={3}
          onChange={(e) => setReason(e.target.value)}
          disabled={busy}
          placeholder={t("cancelDialog.reasonPlaceholder")}
        />
        {mutation.error && (
          <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
            {actionError(mutation.error, "cancel", t)}
          </p>
        )}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="ghost" size="md" onClick={onClose} disabled={busy}>
            {t("cancelDialog.keep")}
          </Button>
          <Button type="button" variant="danger" size="md" onClick={() => mutation.mutate()} disabled={busy}>
            {busy && <Loader2 size={14} className="animate-spin" aria-hidden="true" />}
            {busy ? t("cancelDialog.cancelling") : t("cancelDialog.confirm")}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

// ─── Return ───────────────────────────────────────────────────

function ReturnRequestDialog({
  orderId,
  items,
  onClose,
  onDone,
}: {
  orderId: string;
  items: OrderItem[];
  onClose: () => void;
  onDone: () => void;
}) {
  const t = useTranslations("orders.afterSale");
  // Quantity to return per order item; absent: the item is not returned.
  const [selected, setSelected] = useState<Record<string, number>>(() =>
    items.length === 1 ? { [items[0].id]: items[0].quantity } : {},
  );
  const [reasonCode, setReasonCode] = useState<string>(RETURN_REASONS[0].code);
  const [reason, setReason] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (input: OrderReturnInput) => requestOrderReturn(input),
    onSuccess: onDone,
  });
  const busy = mutation.isPending;

  const submit = () => {
    const lines = items
      .filter((item) => (selected[item.id] ?? 0) > 0)
      .map((item) => ({ order_item_id: item.id, qty: selected[item.id] }));
    if (lines.length === 0) {
      setFormError(t("errors.pickItem"));
      return;
    }
    if (reason.trim() === "") {
      setFormError(t("errors.describeProblem"));
      return;
    }
    setFormError(null);
    mutation.mutate({ order_id: orderId, reason: reason.trim(), reason_code: reasonCode, items: lines });
  };

  return (
    <Modal open onClose={busy ? () => undefined : onClose} title={t("requestReturn")} size="lg">
      <div className="space-y-4">
        <fieldset className="space-y-2" disabled={busy}>
          <legend className="text-sm font-medium text-foreground">{t("returnDialog.itemsLegend")}</legend>
          {items.map((item) => {
            const qty = selected[item.id] ?? 0;
            const checked = qty > 0;
            return (
              <div
                key={item.id}
                className={cn(
                  "flex flex-wrap items-center justify-between gap-3 rounded-xl border px-3 py-2.5",
                  checked ? "border-primary/40 bg-primary/5" : "border-border",
                )}
              >
                <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-sm text-foreground">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) =>
                      setSelected((prev) => {
                        const next = { ...prev };
                        if (e.target.checked) next[item.id] = item.quantity;
                        else delete next[item.id];
                        return next;
                      })
                    }
                    className="h-4 w-4 flex-shrink-0 accent-primary"
                  />
                  <span className="truncate">{item.name}</span>
                </label>
                {checked && item.quantity > 1 && (
                  <QuantitySelector
                    value={qty}
                    onChange={(value) => setSelected((prev) => ({ ...prev, [item.id]: value }))}
                    min={1}
                    max={item.quantity}
                    size="sm"
                  />
                )}
              </div>
            );
          })}
        </fieldset>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="return-reason-code" className="text-sm font-medium text-foreground">
            {t("returnDialog.reasonLabel")}
          </label>
          <select
            id="return-reason-code"
            value={reasonCode}
            onChange={(e) => setReasonCode(e.target.value)}
            disabled={busy}
            className={cn(
              "h-11 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground",
              "focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20",
              "disabled:cursor-not-allowed disabled:opacity-50",
            )}
          >
            {RETURN_REASONS.map((r) => (
              <option key={r.code} value={r.code}>
                {t(`reasons.${r.label}`)}
              </option>
            ))}
          </select>
        </div>

        <Textarea
          id="return-reason"
          label={t("returnDialog.describeLabel")}
          value={reason}
          maxLength={500}
          rows={3}
          onChange={(e) => setReason(e.target.value)}
          disabled={busy}
          placeholder={t("returnDialog.describePlaceholder")}
        />

        {(formError || mutation.error) && (
          <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
            {formError ?? actionError(mutation.error, "return", t)}
          </p>
        )}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="ghost" size="md" onClick={onClose} disabled={busy}>
            {t("returnDialog.close")}
          </Button>
          <Button type="button" variant="primary" size="md" onClick={submit} disabled={busy}>
            {busy && <Loader2 size={14} className="animate-spin" aria-hidden="true" />}
            {busy ? t("returnDialog.sending") : t("returnDialog.send")}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
