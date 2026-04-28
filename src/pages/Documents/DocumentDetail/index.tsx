import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowLeft, ArrowRightLeft, Copy, Download, Pencil, Share2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useDocumentStore, type LineFormItem, type RawDocument, type RawLine } from "@/store/documentStore";
import type { Contact } from "@/types/contact";
import type { DocumentType } from "@/types/document";
import StatusBadge from "../DocumentsList/StatusBadge";
import { fmt, today } from "../DocumentForm/utils";

function mapContact(raw: Record<string, unknown>): Contact {
  return {
    id: raw.id as string,
    userId: raw.user_id as string,
    name: (raw.name as string) ?? "",
    street: (raw.street as string) ?? "",
    city: (raw.city as string) ?? "",
    province: (raw.province as string) ?? "",
    postalCode: (raw.postal_code as string) ?? "",
    email: (raw.email as string) ?? "",
    phone: (raw.phone as string) ?? "",
    entityType: (raw.entity_type as "individual" | "company") ?? "individual",
    taxId: (raw.tax_id as string) ?? "",
    createdAt: raw.created_at as string,
    updatedAt: raw.updated_at as string,
  };
}

function formatDate(isoDate: string) {
  return new Date(isoDate + "T00:00:00").toLocaleDateString("es-ES", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function DocumentDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { t } = useTranslation("documents");

  const { fetchDocument, updateDocumentStatus, convertQuoteToInvoice, createDocument, generateNumber } =
    useDocumentStore();

  const [doc, setDoc] = useState<RawDocument | null>(null);
  const [lines, setLines] = useState<RawLine[]>([]);
  const [contact, setContact] = useState<Contact | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [actionLoading, setActionLoading] = useState<"duplicate" | "convert" | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setLoading(true);
    setNotFound(false);
    setLoadError(false);
    setDoc(null);
    setContact(null);

    (async () => {
      try {
        const result = await fetchDocument(id);
        if (cancelled) return;

        if (!result) {
          setNotFound(true);
          setLoading(false);
          return;
        }

        setDoc(result.doc);
        setLines(result.lines);

        if (result.doc.contact_id) {
          const { data } = await supabase
            .from("contacts")
            .select("*")
            .eq("id", result.doc.contact_id)
            .single();
          if (!cancelled && data) setContact(mapContact(data as Record<string, unknown>));
        }

        if (!cancelled) setLoading(false);
      } catch {
        if (!cancelled) {
          setLoadError(true);
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [id]);

  async function handleStatusChange(status: string) {
    if (!doc) return;
    setStatusUpdating(true);
    setError(null);
    try {
      await updateDocumentStatus(doc.id, status);
      setDoc({ ...doc, status });
    } catch {
      setError(t("detail.errors.statusChange"));
    } finally {
      setStatusUpdating(false);
    }
  }

  async function handleDuplicate() {
    if (!doc) return;
    setActionLoading("duplicate");
    setError(null);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const prefix =
        doc.type === "invoice"
          ? ((user.user_metadata?.company_invoice_prefix as string) ?? "F")
          : ((user.user_metadata?.company_quote_prefix as string) ?? "P");

      const number = await generateNumber(doc.type, prefix);

      const lineItems: LineFormItem[] = lines.map((l) => ({
        _id: crypto.randomUUID(),
        quantity: l.quantity,
        concept: l.concept,
        unitPrice: l.unit_price,
        total: l.total,
      }));

      const lineSubtotal = lineItems.reduce((s, l) => s + l.total, 0);
      const discountAmount = Math.round((lineSubtotal * doc.discount) / 100 * 100) / 100;

      const newId = await createDocument({
        type: doc.type,
        number,
        contactId: doc.contact_id,
        issueDate: today(),
        lines: lineItems,
        discountPercent: doc.discount,
        discountAmount,
        subtotal: doc.subtotal,
        taxAmount: doc.tax_amount,
        total: doc.total,
        notes: doc.notes,
        iban: doc.iban,
      });

      navigate(`/documents/${newId}`);
    } catch {
      setError(t("detail.errors.duplicateFailed"));
    } finally {
      setActionLoading(null);
    }
  }

  async function handleConvertToInvoice() {
    if (!doc) return;
    setActionLoading("convert");
    setError(null);
    try {
      const newId = await convertQuoteToInvoice(doc.id);
      navigate(`/documents/${newId}`);
    } catch {
      setError(t("detail.errors.convertFailed"));
    } finally {
      setActionLoading(null);
    }
  }

  // ── Loading skeleton ──────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 md:px-8 py-6 md:py-8 animate-pulse">
        <div className="h-4 bg-accent/30 rounded w-24 mb-6" />
        <div className="h-7 bg-accent/30 rounded w-48 mb-2" />
        <div className="h-4 bg-accent/20 rounded w-32 mb-8" />
        <div className="flex gap-2 mb-8">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-9 bg-accent/20 rounded-xl w-28" />
          ))}
        </div>
        <div className="bg-surface rounded-2xl h-40 mb-4" />
        <div className="bg-surface rounded-2xl h-56 mb-4" />
        <div className="bg-surface rounded-2xl h-28 mb-4" />
      </div>
    );
  }

  // ── Error / not found ─────────────────────────────────────────────────────
  if (notFound || loadError) {
    return (
      <div className="max-w-3xl mx-auto px-4 md:px-8 py-6 md:py-8">
        <button
          onClick={() => navigate("/documents")}
          className="flex items-center gap-1.5 text-sm text-text-secondary/60 hover:text-text-primary transition-colors mb-8"
        >
          <ArrowLeft size={15} />
          {t("detail.backToList")}
        </button>
        <p className="text-text-secondary/60">
          {notFound ? t("detail.errors.notFound") : t("detail.errors.loadFailed")}
        </p>
      </div>
    );
  }

  if (!doc) return null;

  // ── Derived values ────────────────────────────────────────────────────────
  const lineSubtotal = lines.reduce((s, l) => s + l.total, 0);
  const discountAmount =
    doc.discount > 0 ? Math.round((lineSubtotal * doc.discount) / 100 * 100) / 100 : 0;
  const taxRate = doc.subtotal > 0 ? Math.round((doc.tax_amount / doc.subtotal) * 100) : 0;
  const isDraft = doc.status === "draft";
  const canConvert = doc.type === "quote" && doc.status === "accepted";

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="max-w-3xl mx-auto px-4 md:px-8 py-6 md:py-8">
      {/* Header */}
      <div className="mb-6">
        <button
          onClick={() => navigate("/documents")}
          className="flex items-center gap-1.5 text-sm text-text-secondary/60 hover:text-text-primary transition-colors mb-4"
        >
          <ArrowLeft size={15} />
          {t("detail.backToList")}
        </button>

        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-text-secondary/50 mb-1">
              {doc.type === "invoice" ? t("invoice") : t("quote")}
            </p>
            <h1 className="text-2xl font-display font-semibold text-text-primary">
              {doc.number}
            </h1>
            <p className="text-sm text-text-secondary/60 mt-1">{formatDate(doc.issue_date)}</p>
          </div>

          <div className="pt-0.5">
            <StatusBadge
              docType={doc.type as DocumentType}
              status={doc.status}
              onStatusChange={handleStatusChange}
              updating={statusUpdating}
            />
          </div>
        </div>
      </div>

      {/* Error feedback */}
      {error && (
        <div className="mb-5 px-4 py-3 bg-[#FEE2E2] text-[#B91C1C] rounded-xl text-sm flex items-center justify-between">
          <span>{error}</span>
          <button
            onClick={() => setError(null)}
            className="ml-4 text-[#B91C1C]/60 hover:text-[#B91C1C] transition-colors"
          >
            ✕
          </button>
        </div>
      )}

      {/* Action bar */}
      <div className="flex flex-wrap gap-2 mb-8">
        {isDraft && (
          <button
            onClick={() => navigate(`/documents/${doc.id}/edit`)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-text-primary text-surface rounded-xl text-sm font-medium hover:opacity-90 transition-opacity"
          >
            <Pencil size={14} />
            {t("detail.edit")}
          </button>
        )}

        <button
          disabled
          title={t("detail.downloadPdf")}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-surface border border-accent rounded-xl text-sm font-medium text-text-secondary/50 cursor-not-allowed"
        >
          <Download size={14} />
          {t("detail.downloadPdf")}
        </button>

        <button
          disabled
          title={t("detail.share")}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-surface border border-accent rounded-xl text-sm font-medium text-text-secondary/50 cursor-not-allowed"
        >
          <Share2 size={14} />
          {t("detail.share")}
        </button>

        <button
          onClick={handleDuplicate}
          disabled={actionLoading !== null}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-surface border border-accent rounded-xl text-sm font-medium text-text-primary hover:bg-background transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Copy size={14} />
          {actionLoading === "duplicate" ? t("detail.duplicating") : t("detail.duplicate")}
        </button>

        {canConvert && (
          <button
            onClick={handleConvertToInvoice}
            disabled={actionLoading !== null}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-surface border border-accent rounded-xl text-sm font-medium text-text-primary hover:bg-background transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ArrowRightLeft size={14} />
            {actionLoading === "convert" ? t("detail.converting") : t("detail.convertToInvoice")}
          </button>
        )}
      </div>

      {/* Client section */}
      {contact && (
        <section className="bg-surface rounded-2xl p-5 mb-4">
          <h2 className="text-[11px] font-semibold uppercase tracking-widest text-text-secondary/50 mb-4">
            {t("detail.clientSection")}
          </h2>

          <Link
            to={`/contacts/${contact.id}`}
            className="text-base font-semibold text-text-primary hover:underline underline-offset-2"
          >
            {contact.name}
          </Link>

          <div className="flex items-center gap-2 mt-1.5 mb-3">
            <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wide bg-[#E8E9EB] text-[#6B7280]">
              {contact.entityType === "company" ? t("detail.company") : t("detail.individual")}
            </span>
            {contact.taxId && (
              <span className="text-sm text-text-secondary/60">{contact.taxId}</span>
            )}
          </div>

          <div className="space-y-0.5 text-sm text-text-secondary/70">
            {contact.street && <p>{contact.street}</p>}
            {(contact.city || contact.province || contact.postalCode) && (
              <p>
                {[contact.postalCode, contact.city, contact.province].filter(Boolean).join(", ")}
              </p>
            )}
            {contact.email && <p>{contact.email}</p>}
            {contact.phone && <p>{contact.phone}</p>}
          </div>
        </section>
      )}

      {/* Line items */}
      <section className="bg-surface rounded-2xl p-5 mb-4">
        <h2 className="text-[11px] font-semibold uppercase tracking-widest text-text-secondary/50 mb-4">
          {t("detail.lineItemsSection")}
        </h2>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[360px]">
            <thead>
              <tr className="border-b border-accent/50">
                <th className="text-left text-[11px] font-semibold uppercase tracking-wide text-text-secondary/50 pb-2 pr-3 w-14">
                  {t("detail.columns.quantity")}
                </th>
                <th className="text-left text-[11px] font-semibold uppercase tracking-wide text-text-secondary/50 pb-2 pr-3">
                  {t("detail.columns.concept")}
                </th>
                <th className="text-right text-[11px] font-semibold uppercase tracking-wide text-text-secondary/50 pb-2 pr-3 w-28">
                  {t("detail.columns.unitPrice")}
                </th>
                <th className="text-right text-[11px] font-semibold uppercase tracking-wide text-text-secondary/50 pb-2 w-28">
                  {t("detail.columns.total")}
                </th>
              </tr>
            </thead>
            <tbody>
              {lines.map((line) => (
                <tr key={line.id} className="border-b border-accent/20 last:border-0">
                  <td className="py-3 pr-3 text-sm text-text-secondary/70 tabular-nums">
                    {line.quantity}
                  </td>
                  <td className="py-3 pr-3 text-sm text-text-primary">{line.concept}</td>
                  <td className="py-3 pr-3 text-sm text-text-secondary/70 text-right tabular-nums">
                    {fmt(line.unit_price)}
                  </td>
                  <td className="py-3 text-sm text-text-primary font-medium text-right tabular-nums">
                    {fmt(line.total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Totals */}
      <section className="bg-surface rounded-2xl p-5 mb-4">
        <div className="ml-auto max-w-xs space-y-2">
          {doc.discount > 0 ? (
            <>
              <div className="flex justify-between text-sm">
                <span className="text-text-secondary/70">{t("totals.subtotal")}</span>
                <span className="tabular-nums">{fmt(lineSubtotal)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-text-secondary/70">
                  {t("detail.totals.discount", { rate: doc.discount })}
                </span>
                <span className="tabular-nums text-[#B91C1C]">-{fmt(discountAmount)}</span>
              </div>
              <div className="flex justify-between text-sm border-t border-accent/40 pt-2">
                <span className="text-text-secondary/70">{t("totals.base")}</span>
                <span className="tabular-nums">{fmt(doc.subtotal)}</span>
              </div>
            </>
          ) : (
            <div className="flex justify-between text-sm">
              <span className="text-text-secondary/70">{t("totals.subtotal")}</span>
              <span className="tabular-nums">{fmt(doc.subtotal)}</span>
            </div>
          )}

          <div className="flex justify-between text-sm">
            <span className="text-text-secondary/70">{t("totals.tax", { rate: taxRate })}</span>
            <span className="tabular-nums">{fmt(doc.tax_amount)}</span>
          </div>

          <div className="flex justify-between border-t border-accent pt-2.5 mt-1">
            <span className="text-base font-semibold text-text-primary">{t("totals.total")}</span>
            <span className="text-base font-bold text-text-primary tabular-nums">
              {fmt(doc.total)}
            </span>
          </div>
        </div>
      </section>

      {/* Notes */}
      {doc.notes?.trim() && (
        <section className="bg-surface rounded-2xl p-5 mb-4">
          <h2 className="text-[11px] font-semibold uppercase tracking-widest text-text-secondary/50 mb-3">
            {t("notes")}
          </h2>
          <p className="text-sm text-text-secondary/70 whitespace-pre-wrap">{doc.notes}</p>
        </section>
      )}
    </div>
  );
}
