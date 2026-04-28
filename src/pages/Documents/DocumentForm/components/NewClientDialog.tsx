import { useState } from "react";
import { X } from "lucide-react";
import type { ContactFormData } from "@/types/contact";
import Field from "./Field";
import { inputClass, EMPTY_CLIENT, validateClientForm } from "../utils";

export default function NewClientDialog({
  onSave,
  onClose,
  t,
  tContacts,
  initialData,
  mode = "create",
}: {
  onSave: (form: ContactFormData, saveToAgenda: boolean) => Promise<void>;
  onClose: () => void;
  t: (k: string, opts?: Record<string, unknown>) => string;
  tContacts: (k: string) => string;
  initialData?: ContactFormData;
  mode?: "create" | "edit";
}) {
  const [form, setForm] = useState<ContactFormData>(
    initialData ?? EMPTY_CLIENT,
  );
  const [errors, setErrors] = useState<
    Partial<Record<keyof ContactFormData, string>>
  >({});
  const [stage, setStage] = useState<"form" | "ask">("form");
  const [saving, setSaving] = useState(false);

  function setField(key: keyof ContactFormData, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  }

  function handleContinue() {
    const errs = validateClientForm(form);
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }
    setStage("ask");
  }

  async function handleAnswer(saveToAgenda: boolean) {
    setSaving(true);
    await onSave(form, saveToAgenda);
    setSaving(false);
  }

  const taxIdLabel =
    form.entityType === "company"
      ? tContacts("fields.cif")
      : tContacts("fields.nif");

  return (
    <div className="fixed inset-0 bg-black/40 flex items-end sm:items-center justify-center z-50 px-0 sm:px-4">
      <div className="bg-surface w-full sm:max-w-lg rounded-t-2xl sm:rounded-xl border border-accent p-6 shadow-lg max-h-[90vh] overflow-y-auto">
        {stage === "form" ? (
          <>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-semibold font-display text-text-primary">
                {mode === "edit"
                  ? t("editClientDialog.title")
                  : t("newClientDialog.title")}
              </h2>
              <button
                type="button"
                onClick={onClose}
                className="text-text-secondary/40 hover:text-text-primary transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3">
              {/* Name */}
              <Field label={tContacts("fields.name")} error={errors.name}>
                <input
                  className={inputClass}
                  value={form.name}
                  maxLength={150}
                  placeholder={tContacts("placeholders.name")}
                  autoFocus
                  onChange={(e) => setField("name", e.target.value)}
                />
              </Field>

              {/* Entity type + tax ID */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-text-primary mb-1.5">
                    {tContacts("fields.type")}
                  </label>
                  <div className="flex rounded-lg border border-accent overflow-hidden w-fit">
                    {(["individual", "company"] as const).map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setField("entityType", type)}
                        className={`px-4 py-1.5 text-sm font-medium transition-colors cursor-pointer ${
                          form.entityType === type
                            ? "bg-text-primary text-surface"
                            : "bg-surface text-text-secondary/60 hover:bg-background"
                        }`}
                      >
                        {tContacts(type)}
                      </button>
                    ))}
                  </div>
                  <p className="h-4 mt-1" />
                </div>
                <Field label={taxIdLabel} error={errors.taxId}>
                  <input
                    className={inputClass}
                    value={form.taxId}
                    maxLength={20}
                    placeholder={taxIdLabel}
                    onChange={(e) => setField("taxId", e.target.value)}
                  />
                </Field>
              </div>

              {/* Street */}
              <Field label={tContacts("fields.street")} error={errors.street}>
                <input
                  className={inputClass}
                  value={form.street}
                  maxLength={200}
                  placeholder={tContacts("placeholders.street")}
                  onChange={(e) => setField("street", e.target.value)}
                />
              </Field>

              {/* City / Province / Postal */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <Field label={tContacts("fields.city")} error={errors.city}>
                  <input
                    className={inputClass}
                    value={form.city}
                    maxLength={100}
                    onChange={(e) => setField("city", e.target.value)}
                  />
                </Field>
                <Field
                  label={tContacts("fields.province")}
                  error={errors.province}
                >
                  <input
                    className={inputClass}
                    value={form.province}
                    maxLength={100}
                    onChange={(e) => setField("province", e.target.value)}
                  />
                </Field>
                <div className="col-span-2 sm:col-span-1">
                  <Field
                    label={tContacts("fields.postalCode")}
                    error={errors.postalCode}
                  >
                    <input
                      className={inputClass}
                      value={form.postalCode}
                      maxLength={10}
                      onChange={(e) => setField("postalCode", e.target.value)}
                    />
                  </Field>
                </div>
              </div>

              {/* Email / Phone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field label={tContacts("fields.email")} error={errors.email}>
                  <input
                    className={inputClass}
                    type="email"
                    value={form.email}
                    maxLength={150}
                    placeholder={tContacts("placeholders.email")}
                    onChange={(e) => setField("email", e.target.value)}
                  />
                </Field>
                <Field label={tContacts("fields.phone")} error={errors.phone}>
                  <input
                    className={inputClass}
                    type="tel"
                    value={form.phone}
                    maxLength={20}
                    placeholder={tContacts("placeholders.phone")}
                    onChange={(e) => setField("phone", e.target.value)}
                  />
                </Field>
              </div>
            </div>

            <div className="flex justify-end gap-2 mt-5 pt-5 border-t border-accent/40">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm rounded-lg border border-accent text-text-secondary/70 hover:bg-background transition-colors cursor-pointer"
              >
                {t("newClientDialog.cancel")}
              </button>
              <button
                type="button"
                onClick={handleContinue}
                className="inline-flex items-center gap-2 bg-text-primary text-surface text-sm font-medium px-5 py-2 rounded-lg hover:opacity-90 transition-opacity cursor-pointer"
              >
                {t("newClientDialog.continue")}
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-semibold font-display text-text-primary">
                {form.name}
              </h2>
              <button
                type="button"
                onClick={() => setStage("form")}
                className="text-text-secondary/40 hover:text-text-primary transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <p className="text-sm text-text-secondary/70 mb-5">
              {mode === "edit"
                ? t("editClientDialog.saveChanges")
                : t("saveToContacts")}
            </p>
            <div className="flex flex-col sm:flex-row gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => handleAnswer(true)}
                className="flex-1 inline-flex items-center justify-center gap-2 bg-text-primary text-surface text-sm font-medium px-5 py-2.5 rounded-lg hover:opacity-90 transition-opacity disabled:opacity-60 cursor-pointer"
              >
                {mode === "edit"
                  ? t("editClientDialog.updateAgenda")
                  : t("saveToContactsYes")}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleAnswer(false)}
                className="flex-1 inline-flex items-center justify-center gap-2 border border-accent text-text-primary text-sm font-medium px-5 py-2.5 rounded-lg hover:bg-background transition-colors disabled:opacity-60 cursor-pointer"
              >
                {mode === "edit"
                  ? t("editClientDialog.onlyDocument")
                  : t("saveToContactsNo")}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
