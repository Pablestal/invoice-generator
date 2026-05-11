import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowLeft, ArrowRightLeft, Copy, Download, Eye, FileText, MoreVertical, Pencil, Share2, Trash2, X } from "lucide-react";
import { pdf, PDFViewer } from "@react-pdf/renderer";
import { supabase } from "@/lib/supabase";
import { useDocumentStore, type RawDocument, type RawLine } from "@/store/documentStore";
import type { DocumentType } from "@/types/document";
import StatusBadge from "../DocumentsList/StatusBadge";
import { fmt } from "../DocumentForm/utils";
import DocumentPDF from "../DocumentPDF";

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

  const { fetchDocument, updateDocumentStatus, convertQuoteToInvoice, getNextInvoiceNumber, deleteDocument } =
    useDocumentStore();

  const [doc, setDoc] = useState<RawDocument | null>(null);
  const [lines, setLines] = useState<RawLine[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [actionLoading, setActionLoading] = useState<"duplicate" | "convert" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showConvertConfirm, setShowConvertConfirm] = useState(false);
  const [nextInvoiceNumber, setNextInvoiceNumber] = useState<string | null>(null);
  const [loadingConvertNumber, setLoadingConvertNumber] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [showPdfPreview, setShowPdfPreview] = useState(false);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [companyMeta, setCompanyMeta] = useState<Record<string, unknown> | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showMenu) return;
    function handleClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowMenu(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [showMenu]);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setLoading(true);
    setNotFound(false);
    setLoadError(false);
    setDoc(null);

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

  function handleDuplicate() {
    if (!doc) return;
    navigate("/documents/new", {
      state: {
        prefill: {
          type: doc.type,
          contactId: doc.contact_id,
          lines: lines.map((l) => ({
            _id: crypto.randomUUID(),
            quantity: l.quantity,
            concept: l.concept,
            unitPrice: l.unit_price,
            total: l.total,
          })),
          discountPercent: doc.discount ?? 0,
          notes: doc.notes ?? "",
          iban: doc.iban ?? "",
        },
      },
    });
  }

  async function handleDelete() {
    if (!doc) return;
    setDeleting(true);
    setError(null);
    try {
      await deleteDocument(doc.id);
      navigate("/documents");
    } catch {
      setError(t("detail.errors.deleteFailed"));
      setDeleting(false);
      setShowDeleteConfirm(false);
    }
  }

  async function handleClickConvert() {
    if (!doc) return;
    setLoadingConvertNumber(true);
    setError(null);
    try {
      const number = await getNextInvoiceNumber();
      setNextInvoiceNumber(number);
      setShowConvertConfirm(true);
    } catch {
      setError(t("detail.errors.convertFailed"));
    } finally {
      setLoadingConvertNumber(false);
    }
  }

  async function handleConvertToInvoice() {
    if (!doc || !nextInvoiceNumber) return;
    setActionLoading("convert");
    setError(null);
    setShowConvertConfirm(false);
    try {
      const newId = await convertQuoteToInvoice(doc.id, nextInvoiceNumber);
      navigate(`/documents/${newId}`);
    } catch {
      setError(t("detail.errors.convertFailed"));
    } finally {
      setActionLoading(null);
    }
  }

  async function fetchCompanyMeta() {
    if (companyMeta) return companyMeta;
    const { data: { user } } = await supabase.auth.getUser();
    const meta = user?.user_metadata ?? {};
    setCompanyMeta(meta);
    return meta;
  }

  async function handleOpenPreview() {
    if (!doc) return;
    setLoadingPreview(true);
    setError(null);
    try {
      await fetchCompanyMeta();
      setShowPdfPreview(true);
    } catch {
      setError(t("detail.errors.downloadFailed"));
    } finally {
      setLoadingPreview(false);
    }
  }

  async function handleDownloadPdf() {
    if (!doc) return;
    setDownloadingPdf(true);
    setError(null);
    try {
      const company = await fetchCompanyMeta();
      const blob = await pdf(<DocumentPDF doc={doc} lines={lines} company={company} />).toBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${doc.number}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setError(t("detail.errors.downloadFailed"));
    } finally {
      setDownloadingPdf(false);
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
  const isConverted = doc.type === "quote" && doc.status === "converted" && !!doc.converted_to_invoice_id;
  const hasOriginQuote = doc.type === "invoice" && !!doc.origin_quote_id;

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="max-w-5xl mx-auto px-4 md:px-8 py-6 md:py-8">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={() => navigate("/documents")}
            className="flex items-center gap-1.5 text-sm text-text-secondary/60 hover:text-text-primary transition-colors"
          >
            <ArrowLeft size={15} />
            {t("detail.backToList")}
          </button>

          {/* Mobile contextual menu trigger */}
          <div className="relative sm:hidden" ref={menuRef}>
            <button
              onClick={() => setShowMenu((v) => !v)}
              className="p-2 rounded-xl text-text-secondary/60 hover:text-text-primary hover:bg-accent/20 transition-colors cursor-pointer"
            >
              <MoreVertical size={20} />
            </button>

            {showMenu && (
              <div className="absolute right-0 top-full mt-1 w-52 bg-surface border border-accent rounded-2xl shadow-lg overflow-hidden z-20">
                {isDraft && (
                  <button
                    onClick={() => { setShowMenu(false); navigate(`/documents/${doc.id}/edit`); }}
                    className="w-full flex items-center gap-3 px-4 py-3 text-sm text-text-primary hover:bg-background transition-colors cursor-pointer"
                  >
                    <Pencil size={15} />
                    {t("detail.edit")}
                  </button>
                )}
                <button
                  onClick={() => { setShowMenu(false); handleOpenPreview(); }}
                  disabled={loadingPreview}
                  className="w-full flex items-center gap-3 px-4 py-3 text-sm text-text-primary hover:bg-background transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  <Eye size={15} />
                  {loadingPreview ? t("detail.generatingPdf") : t("detail.previewPdf")}
                </button>
                <button
                  onClick={() => { setShowMenu(false); handleDownloadPdf(); }}
                  disabled={downloadingPdf}
                  className="w-full flex items-center gap-3 px-4 py-3 text-sm text-text-primary hover:bg-background transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  <Download size={15} />
                  {downloadingPdf ? t("detail.generatingPdf") : t("detail.downloadPdf")}
                </button>
                <button
                  disabled
                  className="w-full flex items-center gap-3 px-4 py-3 text-sm text-text-secondary/40 cursor-not-allowed"
                >
                  <Share2 size={15} />
                  {t("detail.share")}
                </button>
                <button
                  onClick={() => { setShowMenu(false); handleDuplicate(); }}
                  disabled={actionLoading !== null}
                  className="w-full flex items-center gap-3 px-4 py-3 text-sm text-text-primary hover:bg-background transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  <Copy size={15} />
                  {t("detail.duplicate")}
                </button>
                {canConvert && (
                  <button
                    onClick={() => { setShowMenu(false); handleClickConvert(); }}
                    disabled={actionLoading !== null || loadingConvertNumber}
                    className="w-full flex items-center gap-3 px-4 py-3 text-sm text-text-primary hover:bg-background transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <ArrowRightLeft size={15} />
                    {actionLoading === "convert" || loadingConvertNumber ? t("detail.converting") : t("detail.convertToInvoice")}
                  </button>
                )}
                {isConverted && (
                  <button
                    onClick={() => { setShowMenu(false); navigate(`/documents/${doc.converted_to_invoice_id}`); }}
                    className="w-full flex items-center gap-3 px-4 py-3 text-sm text-[#4338CA] hover:bg-[#EEF2FF] transition-colors cursor-pointer"
                  >
                    <FileText size={15} />
                    {t("detail.viewLinkedInvoice")}
                  </button>
                )}
                {hasOriginQuote && (
                  <button
                    onClick={() => { setShowMenu(false); navigate(`/documents/${doc.origin_quote_id}`); }}
                    className="w-full flex items-center gap-3 px-4 py-3 text-sm text-text-primary hover:bg-background transition-colors cursor-pointer"
                  >
                    <FileText size={15} />
                    {t("detail.viewOriginQuote")}
                  </button>
                )}
                {isDraft && (
                  <>
                    <div className="border-t border-accent/50 mx-4" />
                    <button
                      onClick={() => { setShowMenu(false); setShowDeleteConfirm(true); }}
                      disabled={actionLoading !== null || deleting}
                      className="w-full flex items-center gap-3 px-4 py-3 text-sm text-[#B91C1C] hover:bg-red-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <Trash2 size={15} />
                      {t("detail.delete")}
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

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

      {/* Action bar — desktop only */}
      <div className="hidden sm:flex flex-wrap gap-2 mb-8">
        {isDraft && (
          <button
            onClick={() => navigate(`/documents/${doc.id}/edit`)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-text-primary text-surface rounded-xl text-sm font-medium hover:opacity-90 transition-opacity"
          >
            <Pencil size={14} />
            {t("detail.edit")}
          </button>
        )}

        {isDraft && (
          <button
            onClick={() => setShowDeleteConfirm(true)}
            disabled={actionLoading !== null || deleting}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-surface border border-accent rounded-xl text-sm font-medium text-[#B91C1C] hover:bg-red-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Trash2 size={14} />
            {t("detail.delete")}
          </button>
        )}

        <button
          onClick={handleOpenPreview}
          disabled={loadingPreview}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-surface border border-accent rounded-xl text-sm font-medium text-text-primary hover:bg-background transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
        >
          <Eye size={14} />
          {loadingPreview ? t("detail.generatingPdf") : t("detail.previewPdf")}
        </button>

        <button
          onClick={handleDownloadPdf}
          disabled={downloadingPdf}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-surface border border-accent rounded-xl text-sm font-medium text-text-primary hover:bg-background transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
        >
          <Download size={14} />
          {downloadingPdf ? t("detail.generatingPdf") : t("detail.downloadPdf")}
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
          {t("detail.duplicate")}
        </button>

        {canConvert && (
          <button
            onClick={handleClickConvert}
            disabled={actionLoading !== null || loadingConvertNumber}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-surface border border-accent rounded-xl text-sm font-medium text-text-primary hover:bg-background transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ArrowRightLeft size={14} />
            {actionLoading === "convert" || loadingConvertNumber ? t("detail.converting") : t("detail.convertToInvoice")}
          </button>
        )}
        {isConverted && (
          <button
            onClick={() => navigate(`/documents/${doc.converted_to_invoice_id}`)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#EEF2FF] border border-[#C7D2FE] rounded-xl text-sm font-medium text-[#4338CA] hover:bg-[#E0E7FF] transition-colors cursor-pointer"
          >
            <FileText size={14} />
            {t("detail.viewLinkedInvoice")}
          </button>
        )}
        {hasOriginQuote && (
          <button
            onClick={() => navigate(`/documents/${doc.origin_quote_id}`)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-surface border border-accent rounded-xl text-sm font-medium text-text-primary hover:bg-background transition-colors cursor-pointer"
          >
            <FileText size={14} />
            {t("detail.viewOriginQuote")}
          </button>
        )}
      </div>

      {/* Two-column layout on desktop. Source order matches mobile: client → lines → totals → notes.
          On desktop, explicit col/row placement puts client+totals+notes in col 1 and lines in col 2. */}
      <div className="md:grid md:grid-cols-[2fr_3fr] md:gap-4 md:items-start">

        {/* Client — desktop: col 1 row 1 */}
        {doc.contact_name && (
          <section className="bg-surface rounded-2xl p-5 mb-4 md:mb-0 md:col-start-1 md:row-start-1">
            <h2 className="text-[11px] font-semibold uppercase tracking-widest text-text-secondary/50 mb-4">
              {t("detail.clientSection")}
            </h2>

            <Link
              to={`/contacts/${doc.contact_id}`}
              className="text-base font-semibold text-text-primary hover:underline underline-offset-2"
            >
              {doc.contact_name}
            </Link>

            <div className="flex items-center gap-2 mt-1.5 mb-3">
              <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wide bg-[#E8E9EB] text-[#6B7280]">
                {doc.contact_entity_type === "company" ? t("detail.company") : t("detail.individual")}
              </span>
              {doc.contact_tax_id && (
                <span className="text-sm text-text-secondary/60">{doc.contact_tax_id}</span>
              )}
            </div>

            <div className="space-y-0.5 text-sm text-text-secondary/70">
              {doc.contact_street && <p>{doc.contact_street}</p>}
              {(doc.contact_city || doc.contact_province || doc.contact_postal_code) && (
                <p>
                  {[doc.contact_postal_code, doc.contact_city, doc.contact_province].filter(Boolean).join(", ")}
                </p>
              )}
              {doc.contact_email && <p>{doc.contact_email}</p>}
              {doc.contact_phone && <p>{doc.contact_phone}</p>}
            </div>
          </section>
        )}

        {/* Lines — desktop: col 2 row 1 spanning down; mobile: between client and totals */}
        <section className="bg-surface rounded-2xl overflow-hidden mb-4 md:mb-0 md:col-start-2 md:row-start-1 md:row-span-3">
          <h2 className="text-[11px] font-semibold uppercase tracking-widest text-text-secondary/50 px-5 pt-5 pb-4">
            {t("detail.lineItemsSection")}
          </h2>

          {/* Mobile: cards */}
          <div className="md:hidden">
            {lines.map((line) => (
              <div key={line.id} className="px-5 py-3 border-t border-accent/30">
                <p className="text-[10px] font-semibold text-text-secondary/50 uppercase tracking-wide mb-1">
                  {t("detail.columns.concept")}
                </p>
                <p className="text-sm text-text-primary mb-3">{line.concept}</p>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <p className="text-[10px] font-semibold text-text-secondary/50 uppercase tracking-wide mb-1">
                      {t("detail.columns.quantity")}
                    </p>
                    <p className="text-sm text-text-secondary/70 tabular-nums">{line.quantity}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold text-text-secondary/50 uppercase tracking-wide mb-1">
                      {t("detail.columns.unitPrice")}
                    </p>
                    <p className="text-sm text-text-secondary/70 tabular-nums">{fmt(line.unit_price)}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold text-text-secondary/50 uppercase tracking-wide mb-1">
                      {t("detail.columns.total")}
                    </p>
                    <p className="text-sm font-semibold text-text-primary tabular-nums">{fmt(line.total)}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop: table */}
          <div className="hidden md:block px-5 pb-5">
            <table className="w-full">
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

        {/* Totals — desktop: col 1 row 2; mobile: after lines */}
        <section className="bg-accent/20 rounded-2xl p-5 mb-4 lg:mb-0 lg:col-start-1 lg:row-start-2">
          <div className="space-y-2">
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

        {/* Notes — desktop: col 1 row 3; mobile: after totals */}
        {doc.notes?.trim() && (
          <section className="bg-surface rounded-2xl p-5 md:col-start-1 md:row-start-3">
            <h2 className="text-[11px] font-semibold uppercase tracking-widest text-text-secondary/50 mb-3">
              {t("notes")}
            </h2>
            <p className="text-sm text-text-secondary/70 whitespace-pre-wrap">{doc.notes}</p>
          </section>
        )}

      </div>

      {/* PDF preview modal */}
      {showPdfPreview && companyMeta && (
        <div className="fixed inset-0 z-50 flex flex-col bg-[#1a1a1a]">
          {/* Top bar */}
          <div className="flex items-center justify-between px-4 py-3 bg-surface border-b border-accent shrink-0">
            <span className="text-sm font-semibold text-text-primary">{doc.number}</span>
            <div className="flex items-center gap-2">
              <button
                onClick={handleDownloadPdf}
                disabled={downloadingPdf}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-text-primary text-surface rounded-lg text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                <Download size={13} />
                {downloadingPdf ? t("detail.generatingPdf") : t("detail.downloadPdf")}
              </button>
              <button
                onClick={() => setShowPdfPreview(false)}
                className="p-1.5 rounded-lg text-text-secondary/60 hover:text-text-primary hover:bg-accent/30 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Viewer */}
          <div className="flex-1 overflow-hidden">
            <PDFViewer style={{ width: "100%", height: "100%", border: "none" }}>
              <DocumentPDF doc={doc} lines={lines} company={companyMeta} />
            </PDFViewer>
          </div>
        </div>
      )}

      {/* Convert to invoice confirmation dialog */}
      {showConvertConfirm && nextInvoiceNumber && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4">
          <div className="bg-surface rounded-2xl p-6 w-full max-w-sm shadow-lg">
            <h2 className="text-base font-semibold text-text-primary mb-2">
              {t("detail.convertConfirm.title")}
            </h2>
            <p className="text-sm text-text-secondary/70 mb-6">
              {t("detail.convertConfirm.message", {
                number: nextInvoiceNumber,
                date: formatDate(new Date().toISOString().split("T")[0]),
              })}
            </p>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setShowConvertConfirm(false)}
                disabled={actionLoading === "convert"}
                className="px-4 py-2 text-sm rounded-xl border border-accent text-text-secondary/70 hover:bg-background transition-colors cursor-pointer disabled:opacity-50"
              >
                {t("detail.convertConfirm.cancel")}
              </button>
              <button
                onClick={handleConvertToInvoice}
                disabled={actionLoading === "convert"}
                className="px-4 py-2 text-sm rounded-xl bg-text-primary text-surface font-medium hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50"
              >
                {actionLoading === "convert" ? t("detail.converting") : t("detail.convertConfirm.confirm")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirmation dialog */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4">
          <div className="bg-surface rounded-2xl p-6 w-full max-w-sm shadow-lg">
            <p className="text-sm text-text-primary mb-6">
              {t("detail.deleteConfirm.message")}
            </p>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                disabled={deleting}
                className="px-4 py-2 text-sm rounded-xl border border-accent text-text-secondary/70 hover:bg-background transition-colors cursor-pointer disabled:opacity-50"
              >
                {t("detail.deleteConfirm.cancel")}
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="px-4 py-2 text-sm rounded-xl bg-[#B91C1C] text-white font-medium hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50"
              >
                {t("detail.deleteConfirm.confirm")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
