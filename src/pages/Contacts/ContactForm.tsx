import { useEffect, useRef, useState } from "react";
import { usePersistedTab } from "@/hooks/usePersistedTab";
import { useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  ChevronRight,
  FileText,
  Pencil,
  Trash2,
} from "lucide-react";
import { useContactStore } from "@/store/contactStore";
import { supabase } from "@/lib/supabase";
import type { Contact, ContactFormData } from "@/types/contact";

// ─── shared helpers ─────────────────────────────────────────────────────────

const EMPTY_FORM: ContactFormData = {
  name: "",
  entityType: "individual",
  taxId: "",
  street: "",
  city: "",
  province: "",
  postalCode: "",
  email: "",
  phone: "",
};

const inputClass =
  "w-full border border-accent rounded-lg px-3 py-2 text-sm bg-background text-text-primary placeholder:text-text-secondary/40 focus:outline-none focus:ring-1 focus:ring-text-primary/20 transition-shadow";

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
      <p className="text-xs text-red-500 mt-1 h-4">{error ?? ""}</p>
    </div>
  );
}

function contactToForm(c: Contact): ContactFormData {
  return {
    name: c.name,
    entityType: c.entityType,
    taxId: c.taxId,
    street: c.street,
    city: c.city,
    province: c.province,
    postalCode: c.postalCode,
    email: c.email,
    phone: c.phone,
  };
}

function validateForm(
  form: ContactFormData,
  t: (key: string, opts?: Record<string, unknown>) => string
): Partial<Record<keyof ContactFormData, string>> {
  const errs: Partial<Record<keyof ContactFormData, string>> = {};
  if (!form.name.trim()) errs.name = t("validation.nameRequired");
  if (form.name.length > 150) errs.name = t("validation.maxLength", { max: 150 });
  if (form.taxId.length > 20) errs.taxId = t("validation.maxLength", { max: 20 });
  if (form.email.length > 150) errs.email = t("validation.maxLength", { max: 150 });
  if (form.phone.length > 20) errs.phone = t("validation.maxLength", { max: 20 });
  if (form.street.length > 200) errs.street = t("validation.maxLength", { max: 200 });
  if (form.city.length > 100) errs.city = t("validation.maxLength", { max: 100 });
  if (form.province.length > 100) errs.province = t("validation.maxLength", { max: 100 });
  if (form.postalCode.length > 10) errs.postalCode = t("validation.maxLength", { max: 10 });
  return errs;
}

async function checkDuplicates(
  form: ContactFormData,
  excludeId: string | null,
  t: (key: string) => string
): Promise<Partial<Record<keyof ContactFormData, string>>> {
  const orParts = [`name.ilike.${form.name.trim()}`];
  if (form.taxId.trim()) orParts.push(`tax_id.eq.${form.taxId.trim()}`);

  let query = supabase
    .from("contacts")
    .select("id, name, tax_id")
    .or(orParts.join(","));

  if (excludeId) query = query.neq("id", excludeId);

  const { data } = await query;
  const errs: Partial<Record<keyof ContactFormData, string>> = {};
  if (!data?.length) return errs;

  const nameLower = form.name.trim().toLowerCase();
  if (data.some((c) => c.name.toLowerCase() === nameLower)) {
    errs.name = t("validation.duplicateName");
  }
  if (form.taxId.trim() && data.some((c) => c.tax_id === form.taxId.trim())) {
    errs.taxId = t("validation.duplicateTaxId");
  }
  return errs;
}

// ─── shared sub-components ──────────────────────────────────────────────────

function EntityBadge({ type }: { type: Contact["entityType"] }) {
  const { t } = useTranslation("contacts");
  const isCompany = type === "company";
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold tracking-wide uppercase ${
        isCompany
          ? "bg-accent/40 text-text-primary"
          : "bg-background border border-accent text-text-secondary/70"
      }`}
    >
      {t(type)}
    </span>
  );
}

// ─── inline edit form (used in both new and detail pages) ──────────────────

function ContactFields({
  form,
  errors,
  setField,
  t,
}: {
  form: ContactFormData;
  errors: Partial<Record<keyof ContactFormData, string>>;
  setField: (key: keyof ContactFormData, value: string) => void;
  t: (key: string) => string;
}) {
  const taxIdLabel = form.entityType === "company" ? t("fields.cif") : t("fields.nif");
  return (
    <>
      <Field label={t("fields.name")} error={errors.name}>
        <input
          className={inputClass}
          value={form.name}
          maxLength={150}
          placeholder={t("placeholders.name")}
          onChange={(e) => setField("name", e.target.value)}
        />
      </Field>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium text-text-primary mb-1.5">
            {t("fields.type")}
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
                {t(type)}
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

      <Field label={t("fields.street")} error={errors.street}>
        <input
          className={inputClass}
          value={form.street}
          maxLength={200}
          placeholder={t("placeholders.street")}
          onChange={(e) => setField("street", e.target.value)}
        />
      </Field>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <Field label={t("fields.city")} error={errors.city}>
          <input
            className={inputClass}
            value={form.city}
            maxLength={100}
            onChange={(e) => setField("city", e.target.value)}
          />
        </Field>
        <Field label={t("fields.province")} error={errors.province}>
          <input
            className={inputClass}
            value={form.province}
            maxLength={100}
            onChange={(e) => setField("province", e.target.value)}
          />
        </Field>
        <div className="col-span-2 sm:col-span-1">
          <Field label={t("fields.postalCode")} error={errors.postalCode}>
            <input
              className={inputClass}
              value={form.postalCode}
              maxLength={10}
              onChange={(e) => setField("postalCode", e.target.value)}
            />
          </Field>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label={t("fields.email")} error={errors.email}>
          <input
            className={inputClass}
            type="email"
            value={form.email}
            maxLength={150}
            placeholder={t("placeholders.email")}
            onChange={(e) => setField("email", e.target.value)}
          />
        </Field>
        <Field label={t("fields.phone")} error={errors.phone}>
          <input
            className={inputClass}
            type="tel"
            value={form.phone}
            maxLength={20}
            placeholder={t("placeholders.phone")}
            onChange={(e) => setField("phone", e.target.value)}
          />
        </Field>
      </div>
    </>
  );
}

// ─── NEW CONTACT FORM (/contacts/new) ────────────────────────────────────────

function NewContactForm() {
  const navigate = useNavigate();
  const { t } = useTranslation("contacts");
  const { createContact } = useContactStore();

  const [form, setForm] = useState<ContactFormData>(EMPTY_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof ContactFormData, string>>>({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  function setField(key: keyof ContactFormData, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  }

  async function handleSave() {
    const errs = validateForm(form, t);
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }
    setSaving(true);
    setSaveError(null);
    try {
      const dupErrs = await checkDuplicates(form, null, t);
      if (Object.keys(dupErrs).length) {
        setErrors(dupErrs);
        setSaving(false);
        return;
      }
      await createContact(form);
      setSaved(true);
      setTimeout(() => navigate("/contacts"), 700);
    } catch (e: unknown) {
      setSaveError(e instanceof Error ? e.message : t("errors.saveFailed"));
      setSaving(false);
    }
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 md:px-8 md:pt-[77px] md:pb-8 pb-8">
      <div className="flex items-center gap-3 mb-6">
        <button
          onClick={() => navigate("/contacts")}
          className="text-text-secondary/50 hover:text-text-primary transition-colors cursor-pointer"
          aria-label={t("title")}
        >
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-xl font-bold font-display text-text-primary">
          {t("newContact")}
        </h1>
      </div>

      <div className="bg-surface rounded-xl border border-accent p-6">
        <ContactFields form={form} errors={errors} setField={setField} t={t} />
      </div>

      {saveError && (
        <p className="mt-3 text-sm text-red-500 text-center">{saveError}</p>
      )}

      <div className="flex justify-end mt-6">
        <button
          onClick={handleSave}
          disabled={saving || saved}
          className="inline-flex items-center gap-2 bg-text-primary text-surface text-sm font-medium px-5 py-2.5 rounded-lg hover:opacity-90 transition-opacity disabled:opacity-60 cursor-pointer"
        >
          {saved ? (
            <>
              <Check size={14} />
              {t("actions.saved")}
            </>
          ) : saving ? (
            t("actions.saving")
          ) : (
            t("actions.save")
          )}
        </button>
      </div>
    </div>
  );
}

// ─── CONTACT DETAIL (/contacts/:id) ─────────────────────────────────────────

type DocStatus = "draft" | "sent" | "accepted" | "rejected" | "paid" | "cancelled";
type DocTab = "invoice" | "quote";

interface DocRow {
  id: string;
  type: "quote" | "invoice";
  number: string;
  issue_date: string;
  total: number;
  status: DocStatus;
}

const STATUS_STYLES: Record<DocStatus, string> = {
  draft: "bg-gray-100 text-gray-500",
  sent: "bg-blue-50 text-blue-600",
  accepted: "bg-green-50 text-green-600",
  paid: "bg-green-50 text-green-600",
  rejected: "bg-red-50 text-red-500",
  cancelled: "bg-red-50 text-red-500",
};

function StatusBadge({ status }: { status: DocStatus }) {
  const { t } = useTranslation("contacts");
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold tracking-wide uppercase ${STATUS_STYLES[status] ?? STATUS_STYLES.draft}`}
    >
      {t(`status.${status}`)}
    </span>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  if (!value) return null;
  return (
    <div className="py-3 border-b border-accent/40 last:border-b-0">
      <p className="text-xs font-medium text-text-secondary/50 mb-0.5 uppercase tracking-wide">
        {label}
      </p>
      <p className="text-sm text-text-primary">{value}</p>
    </div>
  );
}

function InfoCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="text-xs font-medium text-text-secondary/50 mb-0.5 uppercase tracking-wide">
        {label}
      </p>
      <p className="text-sm text-text-primary truncate">{value || "—"}</p>
    </div>
  );
}

function formatAddress(c: Contact): string {
  const line1 = c.street;
  const line2 = [c.postalCode, c.city].filter(Boolean).join(" ");
  const parts = [line1, line2, c.province].filter(Boolean);
  return parts.join(", ");
}

function formatDate(iso: string): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("es-ES", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function ContactDetailPage({ id }: { id: string }) {
  const navigate = useNavigate();
  const { t } = useTranslation("contacts");
  const { contacts, updateContact, deleteContact, fetchContacts } = useContactStore();

  const [contact, setContact] = useState<Contact | null>(null);
  const [pageLoading, setPageLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [form, setForm] = useState<ContactFormData>(EMPTY_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof ContactFormData, string>>>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [linkedCount, setLinkedCount] = useState(0);
  const [deleting, setDeleting] = useState(false);

  const [docs, setDocs] = useState<DocRow[]>([]);
  const [docsLoading, setDocsLoading] = useState(true);
  const [docTab, setDocTab] = usePersistedTab<DocTab>("tab_contact_docs", "invoice");

  const initialized = useRef(false);

  useEffect(() => {
    if (initialized.current) return;

    const existing = contacts.find((c) => c.id === id);
    if (existing) {
      initialized.current = true;
      setContact(existing);
      setForm(contactToForm(existing));
      setPageLoading(false);
    } else {
      supabase
        .from("contacts")
        .select("*")
        .eq("id", id)
        .single()
        .then(({ data }) => {
          if (!data) return;
          initialized.current = true;
          const mapped: Contact = {
            id: data.id,
            userId: data.user_id,
            name: data.name ?? "",
            entityType: data.entity_type ?? "individual",
            taxId: data.tax_id ?? "",
            street: data.street ?? "",
            city: data.city ?? "",
            province: data.province ?? "",
            postalCode: data.postal_code ?? "",
            email: data.email ?? "",
            phone: data.phone ?? "",
            createdAt: data.created_at ?? "",
            updatedAt: data.updated_at ?? "",
          };
          setContact(mapped);
          setForm(contactToForm(mapped));
          fetchContacts();
          setPageLoading(false);
        });
    }
  }, [id, contacts, fetchContacts]);

  useEffect(() => {
    supabase
      .from("documents")
      .select("id, type, number, issue_date, total, status")
      .eq("contact_id", id)
      .order("issue_date", { ascending: false })
      .then(({ data }) => {
        setDocs((data ?? []) as DocRow[]);
        setDocsLoading(false);
      });
  }, [id]);

  function setField(key: keyof ContactFormData, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  }

  function handleCancelEdit() {
    if (contact) setForm(contactToForm(contact));
    setErrors({});
    setSaveError(null);
    setEditMode(false);
  }

  async function handleSave() {
    const errs = validateForm(form, t);
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }
    setSaving(true);
    setSaveError(null);
    try {
      const dupErrs = await checkDuplicates(form, id, t);
      if (Object.keys(dupErrs).length) {
        setErrors(dupErrs);
        setSaving(false);
        return;
      }
      await updateContact(id, form);
      setContact((prev) => (prev ? { ...prev, ...form } : prev));
      setEditMode(false);
    } catch (e: unknown) {
      setSaveError(e instanceof Error ? e.message : t("errors.saveFailed"));
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteClick() {
    const { count } = await supabase
      .from("documents")
      .select("id", { count: "exact", head: true })
      .eq("contact_id", id);
    setLinkedCount(count ?? 0);
    setShowDeleteDialog(true);
  }

  async function handleDeleteConfirm() {
    setDeleting(true);
    try {
      await deleteContact(id);
      navigate("/contacts");
    } catch (e: unknown) {
      setSaveError(e instanceof Error ? e.message : t("errors.deleteFailed"));
      setShowDeleteDialog(false);
      setDeleting(false);
    }
  }

  const filteredDocs = docs.filter((d) => d.type === docTab);

  const taxIdLabel =
    (contact?.entityType ?? form.entityType) === "company"
      ? t("fields.cif")
      : t("fields.nif");

  if (pageLoading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-6 md:px-8 md:pt-[77px]">
        <div className="animate-pulse space-y-4">
          <div className="h-5 w-5 bg-accent/30 rounded" />
          <div className="h-4 w-16 bg-accent/30 rounded" />
          <div className="h-8 w-56 bg-accent/30 rounded" />
          <div className="bg-surface rounded-xl border border-accent p-6 space-y-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-10 bg-accent/20 rounded" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!contact) return null;

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 md:px-8 md:pt-[77px] md:pb-8 pb-20">
      {/* Back */}
      <button
        onClick={() => navigate("/contacts")}
        className="text-text-secondary/50 hover:text-text-primary transition-colors cursor-pointer mb-4 inline-flex"
        aria-label={t("title")}
      >
        <ArrowLeft size={20} />
      </button>

      {/* Contact identity */}
      <div className="mb-5">
        <EntityBadge type={contact.entityType} />
        <h1 className="text-2xl font-bold font-display text-text-primary mt-2 leading-tight">
          {contact.name}
        </h1>
      </div>

      {/* Info card */}
      <div className="bg-surface rounded-xl border border-accent p-6 mb-6">
        {editMode ? (
          <>
            <ContactFields form={form} errors={errors} setField={setField} t={t} />

            {saveError && (
              <p className="mt-1 text-sm text-red-500">{saveError}</p>
            )}

            <div className="flex justify-end gap-2 mt-4 pt-4 border-t border-accent/40">
              <button
                onClick={handleCancelEdit}
                className="px-4 py-2 text-sm rounded-lg border border-accent text-text-secondary/70 hover:bg-background transition-colors cursor-pointer"
              >
                {t("actions.cancel")}
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="inline-flex items-center gap-2 bg-text-primary text-surface text-sm font-medium px-5 py-2 rounded-lg hover:opacity-90 transition-opacity disabled:opacity-60 cursor-pointer"
              >
                {saving ? t("actions.saving") : t("actions.save")}
              </button>
            </div>
          </>
        ) : (
          <>
            <div>
              <div className="grid grid-cols-3 gap-4 py-3 border-b border-accent/40">
                <InfoCell label={taxIdLabel} value={contact.taxId} />
                <InfoCell label={t("fields.email")} value={contact.email} />
                <InfoCell label={t("fields.phone")} value={contact.phone} />
              </div>
              <InfoRow label={t("fields.street")} value={formatAddress(contact) || "—"} />
            </div>

            <div className="flex items-center justify-between mt-4 pt-4 border-t border-accent/40">
              <button
                type="button"
                onClick={handleDeleteClick}
                className="inline-flex items-center gap-1.5 text-sm text-red-500 hover:text-red-600 transition-colors cursor-pointer"
              >
                <Trash2 size={14} />
                {t("actions.delete")}
              </button>
              <button
                onClick={() => setEditMode(true)}
                className="inline-flex items-center gap-2 text-sm font-medium text-text-primary border border-accent px-4 py-2 rounded-lg hover:bg-background transition-colors cursor-pointer"
              >
                <Pencil size={13} />
                {t("actions.edit")}
              </button>
            </div>
          </>
        )}
      </div>

      {/* Document history */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <h2 className="text-base font-semibold font-display text-text-primary">
            {t("detail.documents")}
          </h2>
          <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-accent/40 text-[11px] font-semibold text-text-secondary">
            {docs.length}
          </span>
        </div>

        <div className="flex gap-0 mb-4 border-b border-accent">
          {(["invoice", "quote"] as DocTab[]).map((tab) => (
            <button
              key={tab}
              onClick={() => setDocTab(tab)}
              className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px cursor-pointer ${
                docTab === tab
                  ? "border-text-primary text-text-primary"
                  : "border-transparent text-text-secondary/50 hover:text-text-primary"
              }`}
            >
              {t(`detail.tabs.${tab}`)}
            </button>
          ))}
        </div>

        {docsLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="h-12 bg-surface border border-accent rounded-lg animate-pulse"
              />
            ))}
          </div>
        ) : filteredDocs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 text-center">
            <FileText size={28} className="text-accent mb-2" />
            <p className="text-sm font-medium text-text-primary mb-1">
              {t("detail.noDocuments")}
            </p>
            <p className="text-xs text-text-secondary/50">
              {t("detail.noDocumentsHint")}
            </p>
          </div>
        ) : (
          <div className="bg-surface border border-accent rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead className="hidden md:table-header-group">
                <tr className="border-b border-accent/50 bg-background/60">
                  <th className="text-left px-4 py-3 text-xs font-medium text-text-secondary/50 uppercase tracking-wide">
                    {t("detail.table.number")}
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-text-secondary/50 uppercase tracking-wide">
                    {t("detail.table.date")}
                  </th>
                  <th className="text-right px-4 py-3 text-xs font-medium text-text-secondary/50 uppercase tracking-wide">
                    {t("detail.table.amount")}
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-text-secondary/50 uppercase tracking-wide">
                    {t("detail.table.status")}
                  </th>
                  <th className="px-4 py-3 w-8" />
                </tr>
              </thead>
              <tbody className="divide-y divide-accent/30">
                {filteredDocs.map((doc) => (
                  <>
                    {/* Desktop row */}
                    <tr
                      key={`${doc.id}-desktop`}
                      onClick={() => navigate(`/documents/${doc.id}`)}
                      className="hidden md:table-row hover:bg-background/60 cursor-pointer transition-colors"
                    >
                      <td className="px-4 py-3 font-mono text-xs text-text-primary font-medium">
                        {doc.number}
                      </td>
                      <td className="px-4 py-3 text-text-secondary/70 tabular-nums">
                        {formatDate(doc.issue_date)}
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-text-primary tabular-nums">
                        {doc.total.toLocaleString("es-ES", {
                          style: "currency",
                          currency: "EUR",
                        })}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={doc.status} />
                      </td>
                      <td className="px-4 py-3 text-text-secondary/30">
                        <ChevronRight size={14} />
                      </td>
                    </tr>

                    {/* Mobile card */}
                    <tr
                      key={`${doc.id}-mobile`}
                      onClick={() => navigate(`/documents/${doc.id}`)}
                      className="md:hidden cursor-pointer active:bg-background/60"
                    >
                      <td colSpan={5} className="py-3 px-4">
                        <div className="flex items-center justify-between gap-3">
                          <p className="text-sm font-semibold text-text-primary font-mono">
                            {doc.number}
                          </p>
                          <div className="flex items-center gap-2 shrink-0">
                            <div className="text-right">
                              <p className="text-sm font-medium text-text-primary whitespace-nowrap">
                                {doc.total.toLocaleString("es-ES", {
                                  style: "currency",
                                  currency: "EUR",
                                })}
                              </p>
                              <p className="text-xs text-text-secondary/50">
                                {formatDate(doc.issue_date)}
                              </p>
                            </div>
                            <StatusBadge status={doc.status} />
                          </div>
                        </div>
                      </td>
                    </tr>
                  </>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Delete dialog */}
      {showDeleteDialog && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4">
          <div className="bg-surface rounded-xl border border-accent p-6 max-w-sm w-full shadow-lg">
            {linkedCount > 0 && (
              <div className="flex items-start gap-2 mb-4 text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2.5 text-sm">
                <AlertTriangle size={15} className="shrink-0 mt-0.5" />
                <span>
                  {t("deleteDialog.linkedDocuments", { count: linkedCount })}
                </span>
              </div>
            )}
            <h2 className="text-base font-semibold font-display text-text-primary mb-1">
              {t("deleteDialog.title")}
            </h2>
            <p className="text-sm text-text-secondary/60 mb-5">
              {t("deleteDialog.description")}
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setShowDeleteDialog(false)}
                className="px-4 py-2 text-sm rounded-lg border border-accent text-text-secondary/70 hover:bg-background transition-colors cursor-pointer"
              >
                {t("actions.cancel")}
              </button>
              <button
                onClick={handleDeleteConfirm}
                disabled={deleting}
                className="px-4 py-2 text-sm rounded-lg bg-red-500 text-white hover:bg-red-600 transition-colors disabled:opacity-60 cursor-pointer"
              >
                {deleting ? t("actions.deleting") : t("actions.delete")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── router entry ────────────────────────────────────────────────────────────

export default function ContactFormPage() {
  const { id } = useParams<{ id: string }>();
  const isNew = !id || id === "new";

  if (isNew) return <NewContactForm />;
  return <ContactDetailPage id={id} />;
}
