import { useCallback, useEffect, useRef, useState } from "react";
import { usePersistedTab } from "@/hooks/usePersistedTab";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  FilePlus,
  FileText,
  ChevronUp,
  ChevronDown,
  ChevronsUpDown,
} from "lucide-react";
import { useDocumentStore } from "@/store/documentStore";
import { useContactStore } from "@/store/contactStore";
import type {
  DocumentListFilters,
  DocumentListItem,
} from "@/store/documentStore";
import DocumentRow from "./DocumentsList/DocumentRow";
import AdvancedFilters from "./DocumentsList/AdvancedFilters";

const PAGE_SIZE = 20;

type TabKey = "quote" | "invoice";

const TABS: { key: TabKey; i18nKey: string }[] = [
  { key: "quote", i18nKey: "list.tabs.quotes" },
  { key: "invoice", i18nKey: "list.tabs.invoices" },
];

type SortColumn = "number" | "client" | "date" | "amount" | "status";
type SortDir = "asc" | "desc";

function getSortKey(
  col: SortColumn,
  dir: SortDir,
): DocumentListFilters["sortBy"] {
  const map: Record<
    SortColumn,
    Record<SortDir, DocumentListFilters["sortBy"]>
  > = {
    number: { asc: "number_asc", desc: "number_desc" },
    client: { asc: "client_asc", desc: "client_desc" },
    date: { asc: "date_asc", desc: "date_desc" },
    amount: { asc: "amount_asc", desc: "amount_desc" },
    status: { asc: "status_asc", desc: "status_desc" },
  };
  return map[col][dir];
}

function currentSortCol(
  sortBy: DocumentListFilters["sortBy"],
): SortColumn | null {
  if (!sortBy) return null;
  if (sortBy.startsWith("number")) return "number";
  if (sortBy.startsWith("client")) return "client";
  if (sortBy.startsWith("date")) return "date";
  if (sortBy.startsWith("amount")) return "amount";
  if (sortBy.startsWith("status")) return "status";
  return null;
}

function SortIcon({
  col,
  activeCol,
  sortBy,
}: {
  col: SortColumn;
  activeCol: SortColumn | null;
  sortBy: DocumentListFilters["sortBy"];
}) {
  if (activeCol !== col)
    return <ChevronsUpDown size={12} className="opacity-30" />;
  const asc = sortBy?.endsWith("_asc");
  return asc ? (
    <ChevronUp size={12} className="opacity-70" />
  ) : (
    <ChevronDown size={12} className="opacity-70" />
  );
}

function SkeletonRows() {
  return (
    <tbody>
      {Array.from({ length: 5 }).map((_, i) => (
        <tr key={i} className="border-b border-accent/50 animate-pulse">
          <td className="py-4 px-4">
            <div className="h-4 w-24 bg-accent/40 rounded" />
          </td>
          <td className="py-4 px-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-accent/40" />
              <div className="h-4 w-36 bg-accent/40 rounded" />
            </div>
          </td>
          <td className="py-4 px-4">
            <div className="h-4 w-20 bg-accent/40 rounded" />
          </td>
          <td className="py-4 px-4">
            <div className="h-4 w-16 bg-accent/40 rounded" />
          </td>
          <td className="py-4 px-4">
            <div className="h-6 w-20 bg-accent/40 rounded" />
          </td>
          <td className="py-4 px-4" />
        </tr>
      ))}
    </tbody>
  );
}

function EmptyState({
  hasFilters,
  onReset,
  onCreate,
}: {
  hasFilters: boolean;
  onReset: () => void;
  onCreate: () => void;
}) {
  const { t } = useTranslation("documents");
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      {hasFilters ? (
        <>
          <FileText size={36} className="text-accent mb-3" />
          <p className="text-sm font-medium text-text-primary mb-1">
            {t("list.empty.noResults")}
          </p>
          <button
            onClick={onReset}
            className="mt-3 text-sm font-medium text-text-primary border border-accent rounded-lg px-4 py-2 hover:bg-background transition-colors cursor-pointer"
          >
            {t("list.empty.resetFilters")}
          </button>
        </>
      ) : (
        <>
          <FilePlus size={36} className="text-accent mb-3" />
          <p className="text-sm font-medium text-text-primary mb-1">
            {t("list.empty.noDocuments")}
          </p>
          <button
            onClick={onCreate}
            className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium bg-text-primary text-surface px-4 py-2 rounded-lg hover:opacity-90 transition-opacity"
          >
            {t("list.empty.noDocumentsCta")}
          </button>
        </>
      )}
    </div>
  );
}

export default function DocumentsPage() {
  const { t } = useTranslation("documents");
  const navigate = useNavigate();
  const { fetchDocuments, fetchDocument, updateDocumentStatus, convertQuoteToInvoice, getNextInvoiceNumber, deleteDocument } =
    useDocumentStore();
  const { fetchContacts } = useContactStore();

  // List state
  const [documents, setDocuments] = useState<DocumentListItem[]>([]);
  const [, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [initialLoad, setInitialLoad] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const hasLoadedOnce = useRef(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [convertingId, setConvertingId] = useState<string | null>(null);
  const [pendingConvertId, setPendingConvertId] = useState<string | null>(null);
  const [pendingConvertNumber, setPendingConvertNumber] = useState<string | null>(null);
  const [loadingConvertNumber, setLoadingConvertNumber] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [amountBounds, setAmountBounds] = useState({ min: 0, max: 10000 });

  // Filters
  const [tab, setTab] = usePersistedTab<TabKey>("tab_documents", "invoice");
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [advancedFilters, setAdvancedFilters] = useState<DocumentListFilters>({
    sortBy: "date_desc",
  });

  const sentinelRef = useRef<HTMLDivElement>(null);
  const offsetRef = useRef(0);
  const loadingRef = useRef(false);

  // Load contacts for advanced filter
  useEffect(() => {
    fetchContacts();
  }, [fetchContacts]);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  function buildFilters(): DocumentListFilters {
    return {
      type: tab,
      status: statusFilter ?? undefined,
      search: debouncedSearch || undefined,
      ...advancedFilters,
    };
  }

  const load = useCallback(
    async (reset: boolean) => {
      if (loadingRef.current) return;
      loadingRef.current = true;
      setLoading(true);
      if (reset && hasLoadedOnce.current) setRefreshing(true);

      const currentOffset = reset ? 0 : offsetRef.current;
      try {
        const filters = buildFilters();
        const { items, hasMore: more } = await fetchDocuments(
          filters,
          currentOffset,
          PAGE_SIZE,
        );

        if (reset) {
          setDocuments(items);
          offsetRef.current = items.length;
          setOffset(items.length);
          const hasAmountFilter = advancedFilters.amountMin != null || advancedFilters.amountMax != null;
          if (items.length > 0 && !hasAmountFilter) {
            const totals = items.map((d) => d.total);
            const rawMin = Math.min(...totals);
            const rawMax = Math.max(...totals);
            setAmountBounds({
              min: Math.floor(rawMin),
              max: rawMin === rawMax ? Math.floor(rawMin) : Math.ceil(rawMax),
            });
          }
        } else {
          setDocuments((prev) => [...prev, ...items]);
          offsetRef.current = currentOffset + items.length;
          setOffset((o) => o + items.length);
        }
        setHasMore(more);
      } catch {
        // silent — user will see empty state
      } finally {
        setLoading(false);
        setRefreshing(false);
        loadingRef.current = false;
        if (!hasLoadedOnce.current) {
          hasLoadedOnce.current = true;
          setInitialLoad(false);
        }
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tab, statusFilter, debouncedSearch, advancedFilters, fetchDocuments],
  );

  // Reset + reload on filter change
  useEffect(() => {
    offsetRef.current = 0;
    setOffset(0);
    setHasMore(true);
    load(true);
  }, [load]);

  // Infinite scroll
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loadingRef.current) {
          load(false);
        }
      },
      { threshold: 0.1 },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, load]);

  function handleTabChange(key: TabKey) {
    setTab(key);
    setStatusFilter(null);
  }

  async function handleStatusChange(id: string, status: string) {
    setUpdatingId(id);
    try {
      await updateDocumentStatus(id, status);
      setDocuments((prev) =>
        prev.map((d) => (d.id === id ? { ...d, status } : d)),
      );
    } catch {
      // ignore — badge reverts visually since state wasn't updated
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleConvert(quoteId: string) {
    setLoadingConvertNumber(true);
    try {
      const number = await getNextInvoiceNumber();
      setPendingConvertId(quoteId);
      setPendingConvertNumber(number);
    } catch {
      // silent
    } finally {
      setLoadingConvertNumber(false);
    }
  }

  async function handleConvertConfirm() {
    if (!pendingConvertId || !pendingConvertNumber) return;
    setConvertingId(pendingConvertId);
    setPendingConvertId(null);
    try {
      const newId = await convertQuoteToInvoice(pendingConvertId, pendingConvertNumber);
      navigate(`/documents/${newId}`);
    } catch {
      // silent
    } finally {
      setConvertingId(null);
      setPendingConvertNumber(null);
    }
  }

  function handleRowClick(id: string) {
    navigate(`/documents/${id}`);
  }

  function handleEdit(id: string) {
    navigate(`/documents/${id}/edit`);
  }

  function handlePreviewPdf(id: string) {
    navigate(`/documents/${id}`);
  }

  function handleDownloadPdf(id: string) {
    navigate(`/documents/${id}`);
  }

  async function handleDuplicate(id: string) {
    const result = await fetchDocument(id);
    if (!result) return;
    const { doc, lines } = result;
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

  async function handleDeleteConfirm() {
    if (!pendingDeleteId) return;
    setDeleting(true);
    try {
      await deleteDocument(pendingDeleteId);
      setDocuments((prev) => prev.filter((d) => d.id !== pendingDeleteId));
    } catch {
      // silent — document stays in list
    } finally {
      setDeleting(false);
      setPendingDeleteId(null);
    }
  }

  function handleColumnSort(col: SortColumn) {
    const active = currentSortCol(advancedFilters.sortBy);
    if (active !== col) {
      patchAdvanced({ sortBy: getSortKey(col, "asc") });
    } else if (advancedFilters.sortBy?.endsWith("_asc")) {
      patchAdvanced({ sortBy: getSortKey(col, "desc") });
    } else {
      patchAdvanced({ sortBy: "date_desc" });
    }
  }

  function clearAllFilters() {
    setStatusFilter(null);
    setSearch("");
    setDebouncedSearch("");
    setAdvancedFilters({ sortBy: "date_desc" });
  }

  function patchAdvanced(patch: Partial<DocumentListFilters>) {
    setAdvancedFilters((prev) => ({ ...prev, ...patch }));
  }

  const hasActiveFilters =
    !!statusFilter ||
    !!debouncedSearch ||
    !!advancedFilters.dateFrom ||
    !!advancedFilters.dateTo ||
    advancedFilters.amountMin != null ||
    advancedFilters.amountMax != null;

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 md:px-8 md:pt-[77px] md:pb-8 pb-20">
      {/* Desktop header */}
      <div className="hidden md:block mb-6">
        <h1 className="text-2xl font-bold font-display text-text-primary">
          {t("title")}
        </h1>
        <p className="text-sm text-text-secondary/60 mt-1">
          {t("list.subtitle")}
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-0 border-b border-accent mb-4">
        {TABS.map(({ key, i18nKey }) => (
          <button
            key={key}
            onClick={() => handleTabChange(key)}
            className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px cursor-pointer ${
              tab === key
                ? "border-text-primary text-text-primary"
                : "border-transparent text-text-secondary/50 hover:text-text-primary"
            }`}
          >
            {t(i18nKey)}
          </button>
        ))}
      </div>

      {/* Filter bar */}
      <AdvancedFilters
        filters={advancedFilters}
        tab={tab}
        rangeMin={amountBounds.min}
        rangeMax={amountBounds.max}
        search={search}
        statusFilter={statusFilter}
        onFiltersChange={patchAdvanced}
        onSearchChange={setSearch}
        onStatusChange={(s) => setStatusFilter(s)}
        onClear={clearAllFilters}
      />

      {/* Document list */}
      <div className="bg-surface border border-accent rounded-xl overflow-hidden">
        <table className="w-full">
          {/* Desktop column headers */}
          <thead className="hidden md:table-header-group">
            <tr className="border-b border-accent">
              {(
                ["number", "client", "date", "amount", "status"] as SortColumn[]
              ).map((col) => (
                <th key={col} className="text-left py-3 px-4">
                  <button
                    onClick={() => handleColumnSort(col)}
                    className={`inline-flex items-center gap-1 text-[11px] font-semibold tracking-wider hover:text-text-primary transition-colors cursor-pointer ${currentSortCol(advancedFilters.sortBy) === col ? "text-text-primary" : "text-text-secondary/50"}`}
                  >
                    {t(
                      `list.columns.${col === "number" ? "reference" : col === "date" ? "date" : col === "amount" ? "amount" : col === "client" ? "client" : "status"}`,
                    )}
                    <span className="inline-flex w-3 h-3 items-center justify-center shrink-0">
                      <SortIcon
                        col={col}
                        activeCol={currentSortCol(advancedFilters.sortBy)}
                        sortBy={advancedFilters.sortBy}
                      />
                    </span>
                  </button>
                </th>
              ))}
              <th className="py-3 px-4" />
            </tr>
          </thead>

          {initialLoad ? (
            <SkeletonRows />
          ) : documents.length === 0 && !refreshing ? (
            <tbody>
              <tr>
                <td colSpan={6}>
                  <EmptyState
                    hasFilters={hasActiveFilters}
                    onReset={clearAllFilters}
                    onCreate={() => navigate("/documents/new")}
                  />
                </td>
              </tr>
            </tbody>
          ) : (
            <tbody
              className={refreshing ? "opacity-40 pointer-events-none" : ""}
            >
              {documents.map((doc) => (
                <DocumentRow
                  key={doc.id}
                  item={doc}
                  updatingStatus={updatingId === doc.id}
                  onStatusChange={handleStatusChange}
                  onConvert={convertingId === doc.id || loadingConvertNumber ? () => {} : handleConvert}
                  onRowClick={handleRowClick}
                  onDelete={setPendingDeleteId}
                  onEdit={handleEdit}
                  onPreviewPdf={handlePreviewPdf}
                  onDownloadPdf={handleDownloadPdf}
                  onDuplicate={handleDuplicate}
                />
              ))}
            </tbody>
          )}
        </table>
      </div>

      {/* Load more sentinel + indicator */}
      <div ref={sentinelRef} className="h-4 mt-2" />
      {loading && !initialLoad && (
        <div className="flex justify-center py-4">
          <div className="w-5 h-5 border-2 border-accent border-t-text-primary rounded-full animate-spin" />
        </div>
      )}

      {/* Convert confirmation dialog */}
      {pendingConvertId && pendingConvertNumber && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4">
          <div className="bg-surface rounded-2xl p-6 w-full max-w-sm shadow-lg">
            <h2 className="text-base font-semibold text-text-primary mb-2">
              {t("detail.convertConfirm.title")}
            </h2>
            <p className="text-sm text-text-secondary/70 mb-6">
              {t("detail.convertConfirm.message", {
                number: pendingConvertNumber,
                date: new Date().toLocaleDateString("es-ES", { day: "2-digit", month: "short", year: "numeric" }),
              })}
            </p>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => { setPendingConvertId(null); setPendingConvertNumber(null); }}
                disabled={!!convertingId}
                className="px-4 py-2 text-sm rounded-xl border border-accent text-text-secondary/70 hover:bg-background transition-colors cursor-pointer disabled:opacity-50"
              >
                {t("detail.convertConfirm.cancel")}
              </button>
              <button
                onClick={handleConvertConfirm}
                disabled={!!convertingId}
                className="px-4 py-2 text-sm rounded-xl bg-text-primary text-surface font-medium hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50"
              >
                {convertingId ? t("detail.converting") : t("detail.convertConfirm.confirm")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirmation dialog */}
      {pendingDeleteId && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4">
          <div className="bg-surface rounded-2xl p-6 w-full max-w-sm shadow-lg">
            <p className="text-sm text-text-primary mb-6">
              {t("detail.deleteConfirm.message")}
            </p>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setPendingDeleteId(null)}
                disabled={deleting}
                className="px-4 py-2 text-sm rounded-xl border border-accent text-text-secondary/70 hover:bg-background transition-colors cursor-pointer disabled:opacity-50"
              >
                {t("detail.deleteConfirm.cancel")}
              </button>
              <button
                onClick={handleDeleteConfirm}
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
