"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import {
  MapPin,
  Home,
  Briefcase,
  Users,
  Phone,
  Plus,
  Pencil,
  Trash2,
  Star,
  Loader2,
} from "@/components/icons";
import { Button, Badge, Input, Modal } from "@/components/ui";
import {
  createAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
} from "@/features/account";
import type { Address, AddressInput } from "@/features/account";
import {
  ADDRESS_LABELS,
  DEFAULT_ADDRESS_LABEL,
  DELIVERY_COUNTRIES,
  DEFAULT_COUNTRY_CODE,
} from "@/lib/constants";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import {
  MAX_ADDRESSES,
  addressSaveErrorMessage,
  normalizeAddressPhone,
  type AddressFormMessage,
} from "../models/address-form";

// ─── Constants ───────────────────────────────────────────────

const LABEL_ICONS: Record<string, React.ReactNode> = {
  Domicile: <Home size={18} />,
  Bureau: <Briefcase size={18} />,
  Famille: <Users size={18} />,
};

/**
 * The label of an address is stored as it was chosen (« Domicile »…): the
 * known ones are shown in the language of the screen, any other as typed.
 */
const LABEL_KEYS: Record<string, "home" | "office" | "family" | "other"> = {
  Domicile: "home",
  Bureau: "office",
  Famille: "family",
  Autre: "other",
};

// ─── Props ───────────────────────────────────────────────────

interface AddressListClientProps {
  initialAddresses: Address[];
}

/**
 * Client-side address list with full CRUD capabilities.
 * Add, edit, delete addresses via modals, and set default.
 */
function AddressListClient({ initialAddresses }: AddressListClientProps) {
  const t = useTranslations("account.addresses");
  const tc = useTranslations("account.common");
  const router = useRouter();
  const labelText = (value: string) => {
    const key = LABEL_KEYS[value];
    return key ? t(`labels.${key}`) : value;
  };
  const [addresses, setAddresses] = useState(initialAddresses);

  // ── Form modal state ──
  const [showForm, setShowForm] = useState(false);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);
  const [saving, setSaving] = useState(false);
  const [formMessage, setFormMessage] = useState<AddressFormMessage | null>(null);
  const setFormError = (message: AddressFormMessage | null) => setFormMessage(message);
  const formError = formMessage
    ? "text" in formMessage
      ? formMessage.text
      : t(`errors.${formMessage.key}`, { max: MAX_ADDRESSES })
    : null;

  // ── Delete confirmation state ──
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  // ── Setting default state ──
  const [settingDefaultId, setSettingDefaultId] = useState<string | null>(null);

  // ── Form fields ──
  const [label, setLabel] = useState<string>(DEFAULT_ADDRESS_LABEL);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [addressLine, setAddressLine] = useState("");
  const [addressComplement, setAddressComplement] = useState("");
  const [city, setCity] = useState("");
  const [zone, setZone] = useState("");
  const [state, setState] = useState("");
  const [countryCode, setCountryCode] = useState<string>(DEFAULT_COUNTRY_CODE);
  const [isDefault, setIsDefault] = useState(false);

  // ── Open create form ──
  const openCreateForm = () => {
    setEditingAddress(null);
    setLabel(DEFAULT_ADDRESS_LABEL);
    setFullName("");
    setPhone("");
    setAddressLine("");
    setAddressComplement("");
    setCity("");
    setZone("");
    setState("");
    setCountryCode(DEFAULT_COUNTRY_CODE);
    setIsDefault(addresses.length === 0); // First address is default
    setFormError(null);
    setShowForm(true);
  };

  // ── Open edit form ──
  const openEditForm = (addr: Address) => {
    setEditingAddress(addr);
    setLabel(addr.label);
    setFullName(addr.fullName ?? "");
    setPhone(addr.phone ?? "");
    setAddressLine(addr.addressLine ?? "");
    setAddressComplement(addr.addressComplement ?? "");
    setCity(addr.city);
    setZone(addr.zone ?? "");
    setState(addr.state ?? "");
    setCountryCode(addr.countryCode || DEFAULT_COUNTRY_CODE);
    setIsDefault(addr.isDefault);
    setFormError(null);
    setShowForm(true);
  };

  // ── Save (create or update) ──
  const handleSave = async () => {
    setFormError(null);

    // Validation
    if (!editingAddress && addresses.length >= MAX_ADDRESSES)
      return setFormError({ key: "limit" });
    if (!fullName.trim())
      return setFormError({ key: "fullNameRequired" });
    if (!phone.trim())
      return setFormError({ key: "phoneRequired" });
    const checkedPhone = normalizeAddressPhone(phone, countryCode);
    if (!checkedPhone.ok) return setFormError({ key: checkedPhone.messageKey });
    if (!city.trim()) return setFormError({ key: "cityRequired" });
    if (!zone.trim()) return setFormError({ key: "zoneRequired" });

    const data: AddressInput = {
      label,
      full_name: fullName.trim(),
      phone: checkedPhone.e164,
      // Sans précision de rue, le quartier tient lieu de ligne d'adresse.
      address_line: addressLine.trim() || zone.trim(),
      address_complement: addressComplement.trim() || null,
      city: city.trim(),
      zone: zone.trim(),
      state: state.trim() || null,
      country_code: countryCode,
      is_default: isDefault,
    };

    try {
      setSaving(true);
      if (editingAddress) {
        const updated = await updateAddress(editingAddress.id, data);
        setAddresses((prev) =>
          prev.map((a) => {
            if (a.id === updated.id) return updated;
            // If updated is default, un-default others
            if (updated.isDefault && a.isDefault) return { ...a, isDefault: false };
            return a;
          })
        );
      } else {
        const created = await createAddress(data);
        setAddresses((prev) => {
          if (created.isDefault) {
            return [...prev.map((a) => ({ ...a, isDefault: false })), created];
          }
          return [...prev, created];
        });
      }
      setShowForm(false);
      router.refresh();
    } catch (err) {
      setFormError(addressSaveErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  // ── Delete ──
  const handleDelete = async () => {
    if (!deletingId) return;
    try {
      setDeleting(true);
      await deleteAddress(deletingId);
      setAddresses((prev) => prev.filter((a) => a.id !== deletingId));
      setDeletingId(null);
      router.refresh();
    } catch (err) {
      console.error("Delete address failed:", err);
      setDeletingId(null);
    } finally {
      setDeleting(false);
    }
  };

  // ── Set Default ──
  const handleSetDefault = async (id: string) => {
    try {
      setSettingDefaultId(id);
      await setDefaultAddress(id);
      setAddresses((prev) =>
        prev.map((a) => ({
          ...a,
          isDefault: a.id === id,
        }))
      );
      router.refresh();
    } catch (err) {
      console.error("Set default failed:", err);
    } finally {
      setSettingDefaultId(null);
    }
  };

  return (
    <>
      {/* Header with add button */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
            {t("title")}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {t("count", { count: addresses.length })}
          </p>
        </div>
        <Button variant="primary" size="md" onClick={openCreateForm}>
          <Plus size={16} /> {t("add")}
        </Button>
      </div>

      {/* Address list */}
      {addresses.length === 0 ? (
        <div className="rounded-2xl border border-border/80 bg-white shadow-sm p-8 lg:p-12 text-center">
          <MapPin size={48} className="text-muted-foreground mx-auto mb-4" />
          <p className="text-base font-semibold text-foreground lg:text-lg">
            {t("emptyTitle")}
          </p>
          <p className="text-sm text-muted-foreground mt-1">
            {t("emptyText")}
          </p>
          <Button
            variant="primary"
            size="md"
            className="mt-4"
            onClick={openCreateForm}
          >
            <Plus size={16} /> {t("add")}
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {addresses.map((addr) => (
            <div
              key={addr.id}
              className="rounded-2xl border border-border/80 bg-white shadow-sm p-5 transition-all hover:shadow-md group"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-50 text-primary">
                    {LABEL_ICONS[addr.label] ?? <MapPin size={18} />}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-foreground">
                      {labelText(addr.label)}
                    </p>
                    {addr.isDefault && (
                      <Badge variant="success" size="xs" pill>
                        {t("default")}
                      </Badge>
                    )}
                  </div>
                </div>

                {/* Action buttons */}
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  {!addr.isDefault && (
                    <button
                      onClick={() => handleSetDefault(addr.id)}
                      disabled={settingDefaultId === addr.id}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-primary-50 hover:text-primary transition-colors disabled:opacity-50"
                      title={t("setDefault")}
                    >
                      {settingDefaultId === addr.id ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <Star size={14} />
                      )}
                    </button>
                  )}
                  <button
                    onClick={() => openEditForm(addr)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-primary-50 hover:text-primary transition-colors"
                    title={tc("edit")}
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    onClick={() => setDeletingId(addr.id)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-error/10 hover:text-error transition-colors"
                    title={tc("delete")}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              {addr.fullName && (
                <p className="text-sm font-medium text-foreground">
                  {addr.fullName}
                </p>
              )}
              {addr.addressLine && (
                <p className="text-sm text-muted-foreground mt-0.5">
                  {addr.addressLine}
                </p>
              )}
              {addr.addressComplement && (
                <p className="text-sm text-muted-foreground">
                  {addr.addressComplement}
                </p>
              )}
              <p className="text-sm text-muted-foreground">
                {[addr.zone, addr.city].filter(Boolean).join(", ")}
                {addr.state ? `, ${addr.state}` : ""}
              </p>
              {addr.phone && (
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-2">
                  <Phone size={12} /> {addr.phone}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* ── Create/Edit Address Modal ── */}
      <Modal
        open={showForm}
        onClose={() => setShowForm(false)}
        title={editingAddress ? t("editTitle") : t("newTitle")}
        size="lg"
      >
        <div className="space-y-4">
          {/* Label selector */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">
              {t("type")}
            </label>
            <div className="flex flex-wrap gap-2">
              {ADDRESS_LABELS.map((opt) => (
                <button
                  key={opt}
                  onClick={() => setLabel(opt)}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-sm font-medium border transition-all",
                    label === opt
                      ? "bg-primary text-white border-primary"
                      : "bg-background text-foreground border-border hover:border-primary"
                  )}
                >
                  {labelText(opt)}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label={t("fullName")}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder={t("fullNamePlaceholder")}
              disabled={saving}
            />
            <Input
              label={t("phone")}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+226 70 12 34 56"
              inputMode="tel"
              disabled={saving}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label={t("city")}
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Ouagadougou"
              disabled={saving}
            />
            <Input
              label={t("zone")}
              value={zone}
              onChange={(e) => setZone(e.target.value)}
              placeholder="Tanghin, Secteur 15"
              hint={t("zoneHint")}
              disabled={saving}
            />
          </div>

          <Input
            label={t("street")}
            value={addressLine}
            onChange={(e) => setAddressLine(e.target.value)}
            placeholder={t("streetPlaceholder")}
            disabled={saving}
          />

          <Input
            label={t("complement")}
            value={addressComplement}
            onChange={(e) => setAddressComplement(e.target.value)}
            placeholder={t("complementPlaceholder")}
            disabled={saving}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label={t("state")}
              value={state}
              onChange={(e) => setState(e.target.value)}
              placeholder="Kadiogo"
              disabled={saving}
            />
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="address-country"
                className="text-sm font-medium text-foreground"
              >
                {t("country")}
              </label>
              <select
                id="address-country"
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
                disabled={saving}
                className={cn(
                  "h-11 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground",
                  "focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20",
                  "disabled:cursor-not-allowed disabled:opacity-50"
                )}
              >
                {DELIVERY_COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {t(`countries.${c.code}`)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Default toggle */}
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={isDefault}
              onChange={(e) => setIsDefault(e.target.checked)}
              className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
              disabled={saving}
            />
            <span className="text-sm font-medium text-foreground">
              {t("makeDefault")}
            </span>
          </label>

          {formError && (
            <div className="p-3 rounded-lg bg-error/10 border border-error/20">
              <p className="text-sm text-error">{formError}</p>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <Button
              variant="outline"
              size="md"
              onClick={() => setShowForm(false)}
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
                  <Loader2 size={14} className="animate-spin" />{" "}
                  {tc("saving")}
                </>
              ) : editingAddress ? (
                t("update")
              ) : (
                t("submit")
              )}
            </Button>
          </div>
        </div>
      </Modal>

      {/* ── Delete Confirmation Modal ── */}
      <Modal
        open={!!deletingId}
        onClose={() => setDeletingId(null)}
        title={t("deleteTitle")}
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            {t("deleteConfirm")}
          </p>
          <div className="flex justify-end gap-3">
            <Button
              variant="outline"
              size="md"
              onClick={() => setDeletingId(null)}
              disabled={deleting}
            >
              {tc("cancel")}
            </Button>
            <Button
              variant="primary"
              size="md"
              onClick={handleDelete}
              disabled={deleting}
              className="bg-error hover:bg-error/90 border-error"
            >
              {deleting ? (
                <>
                  <Loader2 size={14} className="animate-spin" /> {tc("deleting")}
                </>
              ) : (
                <>
                  <Trash2 size={14} /> {tc("delete")}
                </>
              )}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}

export { AddressListClient };
