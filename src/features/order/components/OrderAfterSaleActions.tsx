"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Loader2, PackageX, Undo2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { isApiError } from "@/lib/api";
import { Button, Modal, QuantitySelector, Textarea } from "@/components/ui";
import { cancelOrder, requestOrderReturn } from "../queries/order-queries";
import type { OrderReturnInput } from "../queries/order-queries";
import type { OrderItem } from "../models/order";

// ─── Errors ───────────────────────────────────────────────────

const NETWORK_ERROR = "Erreur réseau. Veuillez réessayer.";
const CANCEL_ERROR =
  "Votre commande n'a pas pu être annulée. Réessayez dans un instant ou contactez le support.";
const RETURN_ERROR =
  "Votre demande de retour n'a pas pu être envoyée. Réessayez dans un instant ou contactez le support.";

/**
 * What the buyer is told when the request fails. A refusal of the backend
 * (422) carries its reason in the buyer's words (« déjà prise en charge par
 * un livreur », « délai de retour dépassé »): it is shown. Anything else gets
 * the page's message.
 */
function actionError(err: unknown, fallback: string): string {
  if (isApiError(err)) {
    if (err.code === "NETWORK_ERROR" || err.code === "TIMEOUT") return NETWORK_ERROR;
    if (err.code === "RATE_LIMITED") return "Trop de tentatives. Veuillez patienter un moment.";
    if (err.status === 422 && err.message.trim() !== "") return err.message;
  }
  return fallback;
}

// ─── Return reasons ───────────────────────────────────────────

const RETURN_REASONS = [
  { code: "damaged", label: "Produit endommagé" },
  { code: "wrong_item", label: "Article différent de la commande" },
  { code: "not_as_described", label: "Non conforme à la description" },
  { code: "missing_parts", label: "Article incomplet" },
  { code: "other", label: "Autre motif" },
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
          Annuler la commande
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
          Demander un retour
        </Button>
      )}

      {dialog === "cancel" && (
        <CancelOrderDialog
          orderId={orderId}
          onClose={() => setDialog(null)}
          onDone={() => finish("Votre commande a été annulée.")}
        />
      )}
      {dialog === "return" && (
        <ReturnRequestDialog
          orderId={orderId}
          items={returnableItems}
          onClose={() => setDialog(null)}
          onDone={() =>
            finish("Votre demande de retour a été envoyée. Nous revenons vers vous rapidement.")
          }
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
  const [reason, setReason] = useState("");
  const mutation = useMutation({
    mutationFn: () => cancelOrder(orderId, reason),
    onSuccess: onDone,
  });
  const busy = mutation.isPending;

  return (
    <Modal open onClose={busy ? () => undefined : onClose} title="Annuler la commande" size="md">
      <div className="space-y-4">
        <p className="text-sm text-foreground/80">
          Votre commande sera annulée et ne pourra pas être reprise. Si vous l&apos;avez déjà
          payée en ligne, le remboursement est engagé automatiquement.
        </p>
        <Textarea
          id="cancel-order-reason"
          label="Motif (facultatif)"
          value={reason}
          maxLength={500}
          rows={3}
          onChange={(e) => setReason(e.target.value)}
          disabled={busy}
          placeholder="Dites-nous pourquoi vous annulez"
        />
        {mutation.error && (
          <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
            {actionError(mutation.error, CANCEL_ERROR)}
          </p>
        )}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="ghost" size="md" onClick={onClose} disabled={busy}>
            Garder ma commande
          </Button>
          <Button type="button" variant="danger" size="md" onClick={() => mutation.mutate()} disabled={busy}>
            {busy && <Loader2 size={14} className="animate-spin" aria-hidden="true" />}
            {busy ? "Annulation…" : "Confirmer l'annulation"}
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
      setFormError("Choisissez au moins un article à retourner.");
      return;
    }
    if (reason.trim() === "") {
      setFormError("Décrivez le problème rencontré.");
      return;
    }
    setFormError(null);
    mutation.mutate({ order_id: orderId, reason: reason.trim(), reason_code: reasonCode, items: lines });
  };

  return (
    <Modal open onClose={busy ? () => undefined : onClose} title="Demander un retour" size="lg">
      <div className="space-y-4">
        <fieldset className="space-y-2" disabled={busy}>
          <legend className="text-sm font-medium text-foreground">Articles à retourner</legend>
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
            Motif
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
                {r.label}
              </option>
            ))}
          </select>
        </div>

        <Textarea
          id="return-reason"
          label="Décrivez le problème"
          value={reason}
          maxLength={500}
          rows={3}
          onChange={(e) => setReason(e.target.value)}
          disabled={busy}
          placeholder="Ce qui ne va pas avec le ou les articles"
        />

        {(formError || mutation.error) && (
          <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
            {formError ?? actionError(mutation.error, RETURN_ERROR)}
          </p>
        )}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="ghost" size="md" onClick={onClose} disabled={busy}>
            Fermer
          </Button>
          <Button type="button" variant="primary" size="md" onClick={submit} disabled={busy}>
            {busy && <Loader2 size={14} className="animate-spin" aria-hidden="true" />}
            {busy ? "Envoi…" : "Envoyer la demande"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
