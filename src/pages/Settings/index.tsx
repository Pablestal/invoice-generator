import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Upload, X, Check } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/lib/supabase";

interface CompanyForm {
  company_name: string;
  company_nif: string;
  company_street: string;
  company_city: string;
  company_province: string;
  company_postal_code: string;
  company_phone: string;
  company_email: string;
  company_activity: string;
  company_logo: string;
  company_iban: string;
  company_tax_rate: string;
  company_quote_prefix: string;
  company_invoice_prefix: string;
  company_default_notes: string;
  company_pdf_color: string;
  company_pdf_language: string;
}

const EMPTY_FORM: CompanyForm = {
  company_name: "",
  company_nif: "",
  company_street: "",
  company_city: "",
  company_province: "",
  company_postal_code: "",
  company_phone: "",
  company_email: "",
  company_activity: "",
  company_logo: "",
  company_iban: "",
  company_tax_rate: "",
  company_quote_prefix: "",
  company_invoice_prefix: "",
  company_default_notes: "",
  company_pdf_color: "#7e97ad",
  company_pdf_language: "es",
};

function compressImage(
  file: File,
  maxPx = 600,
  quality = 0.75,
): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxPx / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas
        .getContext("2d")!
        .drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/jpeg", quality));
    };
    img.src = URL.createObjectURL(file);
  });
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-text-primary mb-1.5">
        {label}
      </label>
      {children}
      {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
    </div>
  );
}

const inputClass =
  "w-full border border-accent rounded-lg px-3 py-2 text-sm bg-background text-text-primary placeholder:text-text-secondary/40 focus:outline-none focus:ring-1 focus:ring-text-primary/20 transition-shadow";

export default function SettingsPage() {
  const { t } = useTranslation("settings");
  const { t: tc } = useTranslation("common");
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const currentYear = new Date().getFullYear();

  async function handleLogout() {
    await supabase.auth.signOut();
    navigate("/login");
  }

  const [form, setForm] = useState<CompanyForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [errors, setErrors] = useState<
    Partial<Record<keyof CompanyForm, string>>
  >({});

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) return;
      const m = user.user_metadata ?? {};
      setForm({
        company_name: m.company_name ?? "",
        company_nif: m.company_nif ?? "",
        company_street: m.company_street ?? "",
        company_city: m.company_city ?? "",
        company_province: m.company_province ?? "",
        company_postal_code: m.company_postal_code ?? "",
        company_phone: m.company_phone ?? "",
        company_email: m.company_email ?? "",
        company_activity: m.company_activity ?? "",
        company_logo: m.company_logo ?? "",
        company_iban: m.company_iban ?? "",
        company_tax_rate: m.company_tax_rate ?? "",
        company_quote_prefix: m.company_quote_prefix ?? "",
        company_invoice_prefix: m.company_invoice_prefix ?? "",
        company_default_notes: m.company_default_notes ?? "",
        company_pdf_color: m.company_pdf_color ?? "#7e97ad",
        company_pdf_language: m.company_pdf_language ?? "es",
      });
    });
  }, []);

  function set(key: keyof CompanyForm, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  }

  async function handleLogoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await compressImage(file);
    set("company_logo", compressed);
    e.target.value = "";
  }

  async function handleSave() {
    const errs: typeof errors = {};
    if (!form.company_name.trim()) errs.company_name = t("required");
    if (!form.company_nif.trim()) errs.company_nif = t("required");
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }

    setSaving(true);
    await supabase.auth.updateUser({ data: { ...form } });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  }

  const quotePreview = `${form.company_quote_prefix || "CVN"}-${currentYear}-0001`;
  const invoicePreview = `${form.company_invoice_prefix || "F"}-${currentYear}-0001`;

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 md:px-8 md:pt-[77px] md:pb-8 space-y-10 pb-16">
      {/* ── Section 1: Company Information ── */}
      <Section title={t("company")} description={t("companyDescription")}>
        {/* Logo */}
        <div className="flex items-start gap-4">
          <div className="w-20 h-20 rounded-xl border border-accent bg-background flex items-center justify-center overflow-hidden shrink-0">
            {form.company_logo ? (
              <img
                src={form.company_logo}
                alt="logo"
                className="w-full h-full object-contain"
              />
            ) : (
              <span className="text-xs text-text-secondary/40 text-center px-1 leading-tight">
                {t("logo")}
              </span>
            )}
          </div>
          <div className="space-y-2 pt-1">
            <p className="text-xs text-text-secondary/60">
              {t("logoDescription")}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-1.5 text-xs font-medium border border-accent rounded-lg px-3 py-1.5 bg-surface hover:bg-background transition-colors text-text-primary"
              >
                <Upload size={13} />
                {t("uploadLogo")}
              </button>
              {form.company_logo && (
                <button
                  type="button"
                  onClick={() => set("company_logo", "")}
                  className="inline-flex items-center gap-1 text-xs text-red-500 hover:text-red-600 transition-colors"
                >
                  <X size={13} />
                  {t("removeLogo")}
                </button>
              )}
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleLogoChange}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label={t("companyName")} error={errors.company_name}>
            <input
              className={inputClass}
              value={form.company_name}
              onChange={(e) => set("company_name", e.target.value)}
            />
          </Field>
          <Field label={t("taxId")} error={errors.company_nif}>
            <input
              className={inputClass}
              value={form.company_nif}
              onChange={(e) => set("company_nif", e.target.value)}
            />
          </Field>
        </div>

        <Field label={t("street")}>
          <input
            className={inputClass}
            value={form.company_street}
            onChange={(e) => set("company_street", e.target.value)}
          />
        </Field>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-1">
            <Field label={t("city")}>
              <input
                className={inputClass}
                value={form.company_city}
                onChange={(e) => set("company_city", e.target.value)}
              />
            </Field>
          </div>
          <Field label={t("province")}>
            <input
              className={inputClass}
              value={form.company_province}
              onChange={(e) => set("company_province", e.target.value)}
            />
          </Field>
          <Field label={t("postalCode")}>
            <input
              className={inputClass}
              value={form.company_postal_code}
              onChange={(e) => set("company_postal_code", e.target.value)}
            />
          </Field>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label={t("phone")}>
            <input
              className={inputClass}
              type="tel"
              value={form.company_phone}
              onChange={(e) => set("company_phone", e.target.value)}
            />
          </Field>
          <Field label={t("email")}>
            <input
              className={inputClass}
              type="email"
              value={form.company_email}
              onChange={(e) => set("company_email", e.target.value)}
            />
          </Field>
        </div>

        <Field label={t("activityDescription")}>
          <textarea
            className={`${inputClass} resize-none`}
            rows={4}
            maxLength={500}
            placeholder={t("activityDescriptionPlaceholder")}
            value={form.company_activity}
            onChange={(e) => set("company_activity", e.target.value)}
          />
          <p className="mt-1.5 text-xs text-text-secondary/50 text-right">
            {form.company_activity.length}/500
          </p>
        </Field>
      </Section>

      {/* ── Section 2: Document Preferences ── */}
      <Section
        title={t("documentPreferences")}
        description={t("documentPreferencesDescription")}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label={t("iban")}>
            <input
              className={inputClass}
              value={form.company_iban}
              onChange={(e) => set("company_iban", e.target.value)}
            />
          </Field>
          <Field label={t("taxRate")}>
            <input
              className={inputClass}
              type="number"
              min="0"
              max="100"
              step="0.01"
              value={form.company_tax_rate}
              onChange={(e) => set("company_tax_rate", e.target.value)}
            />
          </Field>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label={t("quotePrefix")}>
            <input
              className={inputClass}
              value={form.company_quote_prefix}
              onChange={(e) => set("company_quote_prefix", e.target.value)}
            />
            <p className="mt-1.5 text-xs text-text-secondary/50">
              {t("prefixPreview")}:{" "}
              <span className="font-mono text-text-primary">
                {quotePreview}
              </span>
            </p>
          </Field>
          <Field label={t("invoicePrefix")}>
            <input
              className={inputClass}
              value={form.company_invoice_prefix}
              onChange={(e) => set("company_invoice_prefix", e.target.value)}
            />
            <p className="mt-1.5 text-xs text-text-secondary/50">
              {t("prefixPreview")}:{" "}
              <span className="font-mono text-text-primary">
                {invoicePreview}
              </span>
            </p>
          </Field>
        </div>

        <Field label={t("defaultNotes")}>
          <textarea
            className={`${inputClass} resize-none`}
            rows={4}
            maxLength={300}
            value={form.company_default_notes}
            onChange={(e) => set("company_default_notes", e.target.value)}
          />
          <p className="mt-1.5 text-xs text-text-secondary/50 text-right">
            {form.company_default_notes.length}/300
          </p>
        </Field>

        <Field label={t("pdfColor")}>
          <div className="flex items-center gap-3">
            <label className="relative shrink-0 cursor-pointer">
              <div
                className="w-10 h-10 rounded-lg border border-accent"
                style={{ backgroundColor: form.company_pdf_color || "#7e97ad" }}
              />
              <input
                type="color"
                className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
                value={form.company_pdf_color || "#7e97ad"}
                onChange={(e) => set("company_pdf_color", e.target.value)}
              />
            </label>
            <input
              className={inputClass}
              value={form.company_pdf_color}
              onChange={(e) => set("company_pdf_color", e.target.value)}
              placeholder="#7e97ad"
              maxLength={7}
            />
          </div>
          <p className="mt-1.5 text-xs text-text-secondary/50">{t("pdfColorHint")}</p>
        </Field>

        <Field label={t("pdfLanguage")}>
          <select
            className={`${inputClass} cursor-pointer`}
            value={form.company_pdf_language}
            onChange={(e) => set("company_pdf_language", e.target.value)}
          >
            <option value="es">Español</option>
            <option value="en">English</option>
          </select>
          <p className="mt-1.5 text-xs text-text-secondary/50">{t("pdfLanguageHint")}</p>
        </Field>
      </Section>
      {/* ── Save ── */}
      <div className="flex items-center justify-end gap-3 pt-2">
        {saved && (
          <span className="inline-flex items-center gap-1.5 text-sm text-green-600">
            <Check size={14} />
            {t("saved")}
          </span>
        )}
        <button
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center gap-2 bg-text-primary text-surface text-sm font-medium px-5 py-2.5 rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50 cursor-pointer"
        >
          {saving ? t("saving") : t("save")}
        </button>
      </div>

      {/* ── Section 3: App Preferences ── */}
      <Section
        title={t("appPreferences")}
        description={t("appPreferencesDescription")}
      >
        <LanguagePicker />
      </Section>

      {/* ── Logout (mobile only) ── */}
      <div className="md:hidden">
        <div className="grid grid-cols-1 gap-6 items-start">
          <div className="bg-surface rounded-xl border border-accent p-4 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-text-primary">
                {tc("action.logout")}
              </p>
              <p className="text-xs text-text-secondary/60 mt-0.5">
                {t("logoutDescription")}
              </p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-2 text-sm font-medium text-red-500 hover:text-red-600 border border-red-200 hover:border-red-300 rounded-lg px-3 py-2 transition-colors"
            >
              {tc("action.logout")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

const LANGUAGES = [
  { code: "es", label: "Español" },
  { code: "en", label: "English" },
];

function LanguagePicker() {
  const { i18n } = useTranslation();
  const current = i18n.language.startsWith("es") ? "es" : "en";

  function change(lang: string) {
    i18n.changeLanguage(lang);
    localStorage.setItem("app-lang", lang);
  }

  return (
    <div className="flex flex-col sm:flex-row gap-3">
      {LANGUAGES.map(({ code, label }) => {
        const active = current === code;
        return (
          <button
            key={code}
            type="button"
            onClick={() => change(code)}
            className={`flex items-center gap-3 px-4 py-2.5 rounded-lg border text-sm transition-colors cursor-pointer w-full sm:w-36 ${
              active
                ? "border-text-primary bg-background font-medium text-text-primary"
                : "border-accent bg-surface text-text-secondary/60 hover:border-text-primary/30 hover:text-text-primary"
            }`}
          >
            <span>{label}</span>
            {active && (
              <Check size={14} className="ml-auto text-text-primary" />
            )}
          </button>
        );
      })}
    </div>
  );
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8 items-start">
      <div>
        <h2 className="text-base font-semibold font-display text-text-primary">
          {title}
        </h2>
        <p className="text-sm text-text-secondary/60 mt-1 leading-relaxed">
          {description}
        </p>
      </div>
      <div className="md:col-span-2">
        <div className="bg-surface rounded-xl border border-accent p-6 space-y-4">
          {children}
        </div>
      </div>
    </div>
  );
}
