import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ChevronRight, FilePlus } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/store/authStore";
import { useDocumentStore, type DocumentListItem } from "@/store/documentStore";
import type { DocumentType } from "@/types/document";
import { fmt } from "@/pages/Documents/DocumentForm/utils";

const DOC_SELECT =
  "id, type, number, contact_id, issue_date, total, status, converted_to_invoice_id, origin_quote_id, contacts(name)";

function formatDate(isoDate: string) {
  return new Date(isoDate + "T00:00:00").toLocaleDateString("es-ES", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function statusColor(status: string) {
  switch (status) {
    case "accepted":
    case "paid":
      return "bg-[#DCFCE7] text-[#15803D]";
    case "sent":
      return "bg-[#DBEAFE] text-[#1D4ED8]";
    case "converted":
      return "bg-[#E0E7FF] text-[#4338CA]";
    case "rejected":
    case "cancelled":
      return "bg-[#FEE2E2] text-[#B91C1C]";
    default:
      return "bg-[#E8E9EB] text-[#6B7280]";
  }
}

function mapRow(row: Record<string, unknown>): DocumentListItem {
  const contacts = row.contacts as { name?: string } | null;
  return {
    id: row.id as string,
    type: row.type as DocumentType,
    number: row.number as string,
    contactId: (row.contact_id as string) ?? null,
    contactName: contacts?.name ?? null,
    issueDate: row.issue_date as string,
    total: row.total as number,
    status: row.status as string,
    convertedToInvoiceId: (row.converted_to_invoice_id as string) ?? null,
    originQuoteId: (row.origin_quote_id as string) ?? null,
  };
}

function StatusPill({ status, docType }: { status: string; docType: DocumentType }) {
  const { t } = useTranslation("documents");
  const ns = docType === "quote" ? "statusQuote" : "statusInvoice";
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold tracking-wide uppercase whitespace-nowrap ${statusColor(status)}`}
    >
      {t(`${ns}.${status}`)}
    </span>
  );
}

function SectionSkeleton() {
  return (
    <div className="bg-surface rounded-2xl p-5 animate-pulse">
      <div className="flex justify-between items-center mb-4">
        <div className="h-4 bg-accent/40 rounded w-40" />
        <div className="h-3 bg-accent/30 rounded w-14" />
      </div>
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          className="py-3 border-t border-accent/30 flex justify-between items-center gap-3"
        >
          <div className="space-y-1.5 flex-1">
            <div className="h-3 bg-accent/30 rounded w-28" />
            <div className="h-3 bg-accent/20 rounded w-20" />
          </div>
          <div className="h-5 bg-accent/30 rounded w-16" />
        </div>
      ))}
    </div>
  );
}

interface DocRowProps {
  item: DocumentListItem;
  noClientLabel: string;
  showConvert?: boolean;
  showDate?: boolean;
  convertLabel: string;
  convertingLabel: string;
  loadingConvertNumber: boolean;
  converting: boolean;
  convertingQuoteId: string | null;
  onConvert: (e: React.MouseEvent, id: string) => void;
  onNavigate: (id: string) => void;
}

function DocRow({
  item,
  noClientLabel,
  showConvert,
  showDate,
  convertLabel,
  convertingLabel,
  loadingConvertNumber,
  converting,
  convertingQuoteId,
  onConvert,
  onNavigate,
}: DocRowProps) {
  const isLoadingThis = loadingConvertNumber && convertingQuoteId === item.id;
  return (
    <div
      onClick={() => onNavigate(item.id)}
      className="group flex items-center gap-3 py-3 border-t border-accent/30 -mx-5 px-5 cursor-pointer hover:bg-background/60 transition-colors"
    >
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-text-primary truncate">{item.number}</p>
        <p className="text-xs text-text-secondary/60 truncate">
          {item.contactName ?? noClientLabel}
          {showDate && (
            <span className="ml-1.5 text-text-secondary/40">
              · {formatDate(item.issueDate)}
            </span>
          )}
        </p>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <StatusPill status={item.status} docType={item.type} />
        <span className="text-sm font-semibold text-text-primary tabular-nums">
          {fmt(item.total)}
        </span>
        {showConvert && (
          <button
            onClick={(e) => onConvert(e, item.id)}
            disabled={loadingConvertNumber || converting}
            className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium bg-text-primary text-surface hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
          >
            {isLoadingThis ? convertingLabel : convertLabel}
          </button>
        )}
        <ChevronRight
          size={14}
          className="text-text-secondary/40 group-hover:text-text-secondary/60 transition-colors shrink-0"
        />
      </div>
    </div>
  );
}

interface SectionProps {
  title: string;
  viewAllLabel?: string;
  viewAllPath?: string;
  items: DocumentListItem[] | null;
  isLoading: boolean;
  emptyText: string;
  emptyCtaText?: string;
  emptyCtaPath?: string;
  showConvert?: boolean;
  showDate?: boolean;
  noClientLabel: string;
  convertLabel: string;
  convertingLabel: string;
  loadingConvertNumber: boolean;
  converting: boolean;
  convertingQuoteId: string | null;
  onConvert: (e: React.MouseEvent, id: string) => void;
  onNavigate: (id: string) => void;
  onNavigatePath: (path: string) => void;
  className?: string;
}

function Section({
  title,
  viewAllLabel,
  viewAllPath,
  items,
  isLoading,
  emptyText,
  emptyCtaText,
  emptyCtaPath,
  showConvert,
  showDate,
  noClientLabel,
  convertLabel,
  convertingLabel,
  loadingConvertNumber,
  converting,
  convertingQuoteId,
  onConvert,
  onNavigate,
  onNavigatePath,
  className,
}: SectionProps) {
  if (isLoading) return <SectionSkeleton />;
  return (
    <div className={`bg-surface rounded-2xl p-5 ${className ?? ""}`}>
      <div className="flex justify-between items-center mb-1">
        <h2 className="text-sm font-semibold text-text-primary">{title}</h2>
        {viewAllLabel && viewAllPath && (
          <button
            onClick={() => onNavigatePath(viewAllPath)}
            className="text-xs text-text-secondary/50 hover:text-text-primary transition-colors cursor-pointer"
          >
            {viewAllLabel}
          </button>
        )}
      </div>
      {!items || items.length === 0 ? (
        <div className="pt-4 pb-1">
          <p className="text-sm text-text-secondary/50">{emptyText}</p>
          {emptyCtaText && emptyCtaPath && (
            <button
              onClick={() => onNavigatePath(emptyCtaPath)}
              className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-text-primary hover:opacity-70 transition-opacity cursor-pointer"
            >
              <FilePlus size={14} />
              {emptyCtaText}
            </button>
          )}
        </div>
      ) : (
        items.map((item) => (
          <DocRow
            key={item.id}
            item={item}
            noClientLabel={noClientLabel}
            showConvert={showConvert}
            showDate={showDate}
            convertLabel={convertLabel}
            convertingLabel={convertingLabel}
            loadingConvertNumber={loadingConvertNumber}
            converting={converting}
            convertingQuoteId={convertingQuoteId}
            onConvert={onConvert}
            onNavigate={onNavigate}
          />
        ))
      )}
    </div>
  );
}

export default function DashboardPage() {
  const { t } = useTranslation("dashboard");
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const { getNextInvoiceNumber, convertQuoteToInvoice } = useDocumentStore();

  const [pendingInvoices, setPendingInvoices] = useState<DocumentListItem[] | null>(null);
  const [pendingQuotes, setPendingQuotes] = useState<DocumentListItem[] | null>(null);
  const [acceptedQuotes, setAcceptedQuotes] = useState<DocumentListItem[] | null>(null);
  const [recentDocs, setRecentDocs] = useState<DocumentListItem[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [convertingQuoteId, setConvertingQuoteId] = useState<string | null>(null);
  const [nextInvoiceNumber, setNextInvoiceNumber] = useState<string | null>(null);
  const [showConvertConfirm, setShowConvertConfirm] = useState(false);
  const [loadingConvertNumber, setLoadingConvertNumber] = useState(false);
  const [converting, setConverting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [r1, r2, r3, r4] = await Promise.all([
        supabase
          .from("documents")
          .select(DOC_SELECT)
          .eq("type", "invoice")
          .eq("status", "sent")
          .order("issue_date", { ascending: true })
          .limit(5),
        supabase
          .from("documents")
          .select(DOC_SELECT)
          .eq("type", "quote")
          .eq("status", "sent")
          .order("issue_date", { ascending: true })
          .limit(5),
        supabase
          .from("documents")
          .select(DOC_SELECT)
          .eq("type", "quote")
          .eq("status", "accepted")
          .order("issue_date", { ascending: true })
          .limit(5),
        supabase
          .from("documents")
          .select(DOC_SELECT)
          .order("created_at", { ascending: false })
          .limit(5),
      ]);
      setPendingInvoices((r1.data ?? []).map(mapRow));
      setPendingQuotes((r2.data ?? []).map(mapRow));
      setAcceptedQuotes((r3.data ?? []).map(mapRow));
      setRecentDocs((r4.data ?? []).map(mapRow));
    } catch {
      setError(t("errors.loadFailed"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleClickConvert(e: React.MouseEvent, quoteId: string) {
    e.stopPropagation();
    setConvertingQuoteId(quoteId);
    setLoadingConvertNumber(true);
    setError(null);
    try {
      const number = await getNextInvoiceNumber();
      setNextInvoiceNumber(number);
      setShowConvertConfirm(true);
    } catch {
      setError(t("errors.convertFailed"));
      setConvertingQuoteId(null);
    } finally {
      setLoadingConvertNumber(false);
    }
  }

  async function handleConvertConfirm() {
    if (!convertingQuoteId || !nextInvoiceNumber) return;
    setConverting(true);
    setShowConvertConfirm(false);
    try {
      await convertQuoteToInvoice(convertingQuoteId, nextInvoiceNumber);
      await loadData();
    } catch {
      setError(t("errors.convertFailed"));
    } finally {
      setConverting(false);
      setConvertingQuoteId(null);
    }
  }

  function handleNavigate(id: string) {
    navigate(`/documents/${id}`);
  }

  function handleNavigatePath(path: string) {
    navigate(path);
  }

  const sharedRowProps = {
    noClientLabel: t("noClient"),
    convertLabel: t("sections.acceptedQuotes.convertToInvoice"),
    convertingLabel: t("converting"),
    loadingConvertNumber,
    converting,
    convertingQuoteId,
    onConvert: handleClickConvert,
    onNavigate: handleNavigate,
    onNavigatePath: handleNavigatePath,
  };

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-8 py-6 md:py-8">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-display font-semibold text-text-primary">
            {t("title")}
          </h1>
          <p className="text-sm text-text-secondary/60 mt-1">
            {t("subtitle", { name: user?.companyName ?? user?.email ?? "" })}
          </p>
        </div>
        <button
          onClick={() => navigate("/documents/new")}
          className="hidden sm:inline-flex shrink-0 items-center gap-2 px-4 py-2.5 bg-text-primary text-surface rounded-xl text-sm font-medium hover:opacity-90 transition-opacity cursor-pointer"
        >
          <FilePlus size={15} />
          {t("createDocument")}
        </button>
      </div>

      {/* Mobile create button */}
      <button
        onClick={() => navigate("/documents/new")}
        className="sm:hidden w-full mb-6 flex items-center justify-center gap-2 px-4 py-3 bg-text-primary text-surface rounded-xl text-sm font-medium hover:opacity-90 transition-opacity cursor-pointer"
      >
        <FilePlus size={15} />
        {t("createDocument")}
      </button>

      {/* Error feedback */}
      {error && (
        <div className="mb-6 px-4 py-3 bg-[#FEE2E2] text-[#B91C1C] rounded-xl text-sm flex items-center justify-between">
          <span>{error}</span>
          <button
            onClick={() => setError(null)}
            className="ml-4 text-[#B91C1C]/60 hover:text-[#B91C1C] transition-colors cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/*
        Mobile: single-column, DOM order (invoices → pending quotes → accepted quotes → recent docs)
        Desktop: 2-column grid with explicit row/col placement
          col 1: invoices (row 1), recent docs (row 2)
          col 2: accepted quotes (row 1), pending quotes (row 2)
      */}
      <div className="space-y-4 md:space-y-0 md:grid md:grid-cols-2 md:gap-6 md:items-start">
        <Section
          {...sharedRowProps}
          className="md:col-start-1 md:row-start-1"
          title={t("sections.pendingInvoices.title")}
          viewAllLabel={t("sections.pendingInvoices.viewAll")}
          viewAllPath="/documents?type=invoice&status=sent"
          items={pendingInvoices}
          isLoading={loading}
          emptyText={t("sections.pendingInvoices.empty")}
        />

        <Section
          {...sharedRowProps}
          className="md:col-start-2 md:row-start-2"
          title={t("sections.pendingQuotes.title")}
          viewAllLabel={t("sections.pendingQuotes.viewAll")}
          viewAllPath="/documents?type=quote&status=sent"
          items={pendingQuotes}
          isLoading={loading}
          emptyText={t("sections.pendingQuotes.empty")}
        />

        <Section
          {...sharedRowProps}
          className="md:col-start-2 md:row-start-1"
          title={t("sections.acceptedQuotes.title")}
          viewAllLabel={t("sections.acceptedQuotes.viewAll")}
          viewAllPath="/documents?type=quote&status=accepted"
          items={acceptedQuotes}
          isLoading={loading}
          emptyText={t("sections.acceptedQuotes.empty")}
          showConvert
        />

        <Section
          {...sharedRowProps}
          className="md:col-start-1 md:row-start-2"
          title={t("sections.recentDocs.title")}
          items={recentDocs}
          isLoading={loading}
          emptyText={t("sections.recentDocs.empty")}
          emptyCtaText={t("sections.recentDocs.createCta")}
          emptyCtaPath="/documents/new"
          showDate
        />
      </div>

      {/* Convert confirmation dialog */}
      {showConvertConfirm && nextInvoiceNumber && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4">
          <div className="bg-surface rounded-2xl p-6 w-full max-w-sm shadow-lg">
            <h2 className="text-base font-semibold text-text-primary mb-2">
              {t("convertConfirm.title")}
            </h2>
            <p className="text-sm text-text-secondary/70 mb-6">
              {t("convertConfirm.message", {
                number: nextInvoiceNumber,
                date: formatDate(new Date().toISOString().split("T")[0]),
              })}
            </p>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => {
                  setShowConvertConfirm(false);
                  setConvertingQuoteId(null);
                }}
                disabled={converting}
                className="px-4 py-2 text-sm rounded-xl border border-accent text-text-secondary/70 hover:bg-background transition-colors cursor-pointer disabled:opacity-50"
              >
                {t("convertConfirm.cancel")}
              </button>
              <button
                onClick={handleConvertConfirm}
                disabled={converting}
                className="px-4 py-2 text-sm rounded-xl bg-text-primary text-surface font-medium hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50"
              >
                {converting ? t("converting") : t("convertConfirm.confirm")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
