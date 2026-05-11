import { useState, useRef, useEffect } from "react";
import { Search, ChevronDown, X, SlidersHorizontal } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { DocumentListFilters } from "@/store/documentStore";

const inputClass =
  "w-full px-3 py-2 text-sm bg-surface border border-accent rounded-xl text-text-primary placeholder:text-text-secondary/40 focus:outline-none focus:ring-1 focus:ring-text-primary/20 transition-shadow";

const labelClass = "block text-xs font-medium text-text-secondary/60 mb-1";

const sectionLabelClass =
  "text-[11px] font-semibold uppercase tracking-wider text-text-secondary/50 mb-3";

const RANGE_STEP = 50;

type TabKey = "quote" | "invoice";
type OpenPanel = "date" | "amount" | "status" | null;

const QUOTE_STATUSES = ["draft", "sent", "accepted", "rejected"] as const;
const INVOICE_STATUSES = ["draft", "sent", "paid", "cancelled"] as const;

function formatEur(v: number) {
  return v.toLocaleString("es-ES", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  });
}

function statusColors(status: string): { active: string; inactive: string } {
  switch (status) {
    case "accepted":
    case "paid":
      return {
        active: "bg-[#DCFCE7] text-[#15803D] border-[#DCFCE7]",
        inactive:
          "bg-surface border-accent text-[#15803D]/60 hover:border-[#DCFCE7] hover:bg-[#DCFCE7]/30",
      };
    case "sent":
      return {
        active: "bg-[#DBEAFE] text-[#1D4ED8] border-[#DBEAFE]",
        inactive:
          "bg-surface border-accent text-[#1D4ED8]/60 hover:border-[#DBEAFE] hover:bg-[#DBEAFE]/30",
      };
    case "rejected":
    case "cancelled":
      return {
        active: "bg-[#FEE2E2] text-[#B91C1C] border-[#FEE2E2]",
        inactive:
          "bg-surface border-accent text-[#B91C1C]/60 hover:border-[#FEE2E2] hover:bg-[#FEE2E2]/30",
      };
    default:
      return {
        active: "bg-[#E8E9EB] text-[#6B7280] border-[#E8E9EB]",
        inactive:
          "bg-surface border-accent text-[#6B7280]/60 hover:border-[#E8E9EB] hover:bg-[#E8E9EB]/30",
      };
  }
}

interface RangeSliderProps {
  min: number;
  max: number;
  valueMin: number;
  valueMax: number;
  onChangeMin: (v: number) => void;
  onChangeMax: (v: number) => void;
}

function PriceRangeSlider({
  min,
  max,
  valueMin,
  valueMax,
  onChangeMin,
  onChangeMax,
}: RangeSliderProps) {
  const range = max - min || 1;
  const pct = (v: number) => ((v - min) / range) * 100;
  const step = Math.max(1, Math.round(range / 200) * RANGE_STEP / RANGE_STEP);

  const [localMin, setLocalMin] = useState(valueMin);
  const [localMax, setLocalMax] = useState(valueMax);

  useEffect(() => { setLocalMin(valueMin); }, [valueMin]);
  useEffect(() => { setLocalMax(valueMax); }, [valueMax]);

  return (
    <div className="px-1">
      <div className="flex justify-between text-xs font-medium text-text-primary mb-3">
        <span>{formatEur(localMin)}</span>
        <span>{localMax >= max ? "∞" : formatEur(localMax)}</span>
      </div>

      <div className="relative h-5 flex items-center">
        <div className="absolute inset-x-0 h-1 bg-accent/50 rounded-full" />
        <div
          className="absolute h-1 bg-text-primary rounded-full"
          style={{ left: `${pct(localMin)}%`, right: `${100 - pct(localMax)}%` }}
        />
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={localMin}
          disabled={min === max}
          onChange={(e) => {
            const v = Number(e.target.value);
            if (v <= localMax) setLocalMin(v);
          }}
          onPointerUp={() => onChangeMin(localMin)}
          className="absolute inset-0 w-full appearance-none bg-transparent range-thumb pointer-events-none disabled:cursor-not-allowed"
          style={{ zIndex: 3 }}
        />
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={localMax}
          disabled={min === max}
          onChange={(e) => {
            const v = Number(e.target.value);
            if (v >= localMin) setLocalMax(v);
          }}
          onPointerUp={() => onChangeMax(localMax)}
          className="absolute inset-0 w-full appearance-none bg-transparent range-thumb pointer-events-none disabled:cursor-not-allowed"
          style={{ zIndex: 4 }}
        />
      </div>

      <div className="flex justify-between text-[10px] text-text-secondary/40 mt-2">
        <span>{formatEur(min)}</span>
        <span>{formatEur(max)}+</span>
      </div>
    </div>
  );
}

interface Props {
  filters: DocumentListFilters;
  tab: TabKey;
  rangeMin: number;
  rangeMax: number;
  search: string;
  statusFilter: string | null;
  onFiltersChange: (patch: Partial<DocumentListFilters>) => void;
  onSearchChange: (v: string) => void;
  onStatusChange: (status: string | null) => void;
  onClear: () => void;
}

export default function AdvancedFilters({
  filters,
  tab,
  rangeMin,
  rangeMax,
  search,
  statusFilter,
  onFiltersChange,
  onSearchChange,
  onStatusChange,
  onClear,
}: Props) {
  const { t } = useTranslation("documents");
  const [open, setOpen] = useState<OpenPanel>(null);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onOutsideClick(e: MouseEvent) {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setOpen(null);
      }
    }
    document.addEventListener("mousedown", onOutsideClick);
    return () => document.removeEventListener("mousedown", onOutsideClick);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileDrawerOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [mobileDrawerOpen]);

  const statuses = tab === "quote" ? QUOTE_STATUSES : INVOICE_STATUSES;
  const sliderMin = filters.amountMin ?? rangeMin;
  const sliderMax = filters.amountMax ?? rangeMax;

  const hasDateFilter = !!filters.dateFrom || !!filters.dateTo;
  const hasAmountFilter = filters.amountMin != null || filters.amountMax != null;
  const hasNonSearchFilter = hasDateFilter || hasAmountFilter || !!statusFilter;
  const hasAnyFilter = hasNonSearchFilter || !!search;

  function dropdownBtnClass(active: boolean, isOpen: boolean) {
    const base =
      "inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-xl border transition-colors cursor-pointer whitespace-nowrap";
    if (isOpen)
      return `${base} border-text-primary text-text-primary bg-surface`;
    if (active)
      return `${base} border-text-primary/40 text-text-primary bg-surface`;
    return `${base} border-accent text-text-secondary/70 bg-surface hover:border-text-primary/30 hover:text-text-primary`;
  }

  function toggle(panel: OpenPanel) {
    setOpen((prev) => (prev === panel ? null : panel));
  }

  function handleClear() {
    onClear();
    setOpen(null);
    setMobileDrawerOpen(false);
  }

  return (
    <>
      <div ref={barRef} className="flex flex-wrap gap-2 items-center mb-4">
        {/* Search */}
        <div className="relative flex-1 min-w-0 md:min-w-[300px] md:max-w-[400px]">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary/40 pointer-events-none"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={t("list.searchPlaceholder")}
            className={`${inputClass} pl-8 ${search ? "pr-8" : ""}`}
          />
          {search && (
            <button
              onClick={() => onSearchChange("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary/40 hover:text-text-primary transition-colors cursor-pointer"
            >
              <X size={13} />
            </button>
          )}
        </div>

        {/* Mobile: filter icon button */}
        <button
          onClick={() => setMobileDrawerOpen(true)}
          className={`md:hidden relative w-9 h-9 flex items-center justify-center rounded-xl border bg-surface transition-colors cursor-pointer shrink-0 ${
            hasNonSearchFilter
              ? "border-text-primary/40 text-text-primary"
              : "border-accent text-text-secondary/60 hover:border-text-primary/30 hover:text-text-primary"
          }`}
        >
          <SlidersHorizontal size={15} />
          {hasNonSearchFilter && (
            <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-text-primary" />
          )}
        </button>

        {/* Desktop: filter dropdown buttons */}
        <div className="hidden md:flex items-center gap-2 flex-wrap shrink-0">
          {/* Fecha */}
          <div className="relative">
            <button
              onClick={() => toggle("date")}
              className={dropdownBtnClass(hasDateFilter, open === "date")}
            >
              {t("list.filters.dateRange")}
              {hasDateFilter && (
                <span className="w-1.5 h-1.5 rounded-full bg-text-primary shrink-0" />
              )}
              <ChevronDown
                size={12}
                className={`transition-transform shrink-0 ${open === "date" ? "rotate-180" : ""}`}
              />
            </button>
            {open === "date" && (
              <div className="absolute top-full mt-1.5 left-0 z-50 bg-surface border border-accent rounded-xl shadow-sm p-4 w-64">
                <label className={labelClass}>{t("list.filters.dateFrom")}</label>
                <input
                  type="date"
                  value={filters.dateFrom ?? ""}
                  onChange={(e) =>
                    onFiltersChange({ dateFrom: e.target.value || undefined })
                  }
                  className={`${inputClass} mb-3`}
                />
                <label className={labelClass}>{t("list.filters.dateTo")}</label>
                <input
                  type="date"
                  value={filters.dateTo ?? ""}
                  onChange={(e) =>
                    onFiltersChange({ dateTo: e.target.value || undefined })
                  }
                  className={inputClass}
                />
              </div>
            )}
          </div>

          {/* Importe */}
          <div className="relative">
            <button
              onClick={() => toggle("amount")}
              className={dropdownBtnClass(hasAmountFilter, open === "amount")}
            >
              {t("list.filters.amount")}
              {hasAmountFilter && (
                <span className="w-1.5 h-1.5 rounded-full bg-text-primary shrink-0" />
              )}
              <ChevronDown
                size={12}
                className={`transition-transform shrink-0 ${open === "amount" ? "rotate-180" : ""}`}
              />
            </button>
            {open === "amount" && (
              <div className="absolute top-full mt-1.5 left-0 z-50 bg-surface border border-accent rounded-xl shadow-sm p-4 w-56">
                <p className={`${labelClass} mb-3`}>{t("list.filters.amountRange")}</p>
                <PriceRangeSlider
                  min={rangeMin}
                  max={rangeMax}
                  valueMin={sliderMin}
                  valueMax={sliderMax}
                  onChangeMin={(v) =>
                    onFiltersChange({ amountMin: v > rangeMin ? v : undefined })
                  }
                  onChangeMax={(v) =>
                    onFiltersChange({ amountMax: v < rangeMax ? v : undefined })
                  }
                />
              </div>
            )}
          </div>

          {/* Estado */}
          <div className="relative">
            <button
              onClick={() => toggle("status")}
              className={dropdownBtnClass(!!statusFilter, open === "status")}
            >
              {t("list.filters.status")}
              {statusFilter && (
                <span className="w-1.5 h-1.5 rounded-full bg-text-primary shrink-0" />
              )}
              <ChevronDown
                size={12}
                className={`transition-transform shrink-0 ${open === "status" ? "rotate-180" : ""}`}
              />
            </button>
            {open === "status" && (
              <div className="absolute top-full mt-1.5 left-0 z-50 bg-surface border border-accent rounded-xl shadow-sm p-3 w-max">
                <div className="flex flex-col gap-1.5">
                  {statuses.map((s) => (
                    <button
                      key={s}
                      onClick={() => onStatusChange(statusFilter === s ? null : s)}
                      className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors cursor-pointer ${
                        statusFilter === s
                          ? statusColors(s).active
                          : statusColors(s).inactive
                      }`}
                    >
                      {tab === "quote"
                        ? t(`statusQuote.${s}`)
                        : t(`statusInvoice.${s}`)}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Desktop clear */}
          {hasAnyFilter && (
            <button
              onClick={handleClear}
              className="text-sm font-medium text-text-secondary/60 hover:text-text-primary transition-colors cursor-pointer"
            >
              {t("list.filters.clearFilters")}
            </button>
          )}
        </div>
      </div>

      {/* Mobile drawer backdrop */}
      <div
        className={`md:hidden fixed inset-0 z-[55] bg-black/30 transition-opacity duration-300 ${
          mobileDrawerOpen ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
        onClick={() => setMobileDrawerOpen(false)}
      />

      {/* Mobile drawer */}
      <div
        className={`md:hidden fixed top-0 left-0 bottom-0 z-[60] w-72 bg-surface flex flex-col shadow-xl transition-transform duration-300 ${
          mobileDrawerOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Drawer header */}
        <div className="flex items-center justify-between px-4 py-4 border-b border-accent shrink-0">
          <span className="text-sm font-semibold text-text-primary">
            {t("list.filters.drawerTitle")}
          </span>
          <button
            onClick={() => setMobileDrawerOpen(false)}
            className="w-7 h-7 flex items-center justify-center rounded-lg text-text-secondary/60 hover:text-text-primary hover:bg-background transition-colors cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>

        {/* Drawer content */}
        <div className="flex-1 overflow-y-auto">
          {/* Fecha */}
          <div className="px-4 py-4 border-b border-accent">
            <p className={sectionLabelClass}>{t("list.filters.dateRange")}</p>
            <label className={labelClass}>{t("list.filters.dateFrom")}</label>
            <input
              type="date"
              value={filters.dateFrom ?? ""}
              onChange={(e) =>
                onFiltersChange({ dateFrom: e.target.value || undefined })
              }
              className={`${inputClass} mb-3`}
            />
            <label className={labelClass}>{t("list.filters.dateTo")}</label>
            <input
              type="date"
              value={filters.dateTo ?? ""}
              onChange={(e) =>
                onFiltersChange({ dateTo: e.target.value || undefined })
              }
              className={inputClass}
            />
          </div>

          {/* Importe */}
          <div className="px-4 py-4 border-b border-accent">
            <p className={sectionLabelClass}>{t("list.filters.amountRange")}</p>
            <PriceRangeSlider
              min={rangeMin}
              max={rangeMax}
              valueMin={sliderMin}
              valueMax={sliderMax}
              onChangeMin={(v) =>
                onFiltersChange({ amountMin: v > rangeMin ? v : undefined })
              }
              onChangeMax={(v) =>
                onFiltersChange({ amountMax: v < rangeMax ? v : undefined })
              }
            />
          </div>

          {/* Estado */}
          <div className="px-4 py-4 border-b border-accent">
            <p className={sectionLabelClass}>{t("list.filters.status")}</p>
            <div className="flex flex-wrap gap-2">
              {statuses.map((s) => (
                <button
                  key={s}
                  onClick={() => onStatusChange(statusFilter === s ? null : s)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors cursor-pointer ${
                    statusFilter === s
                      ? statusColors(s).active
                      : statusColors(s).inactive
                  }`}
                >
                  {tab === "quote"
                    ? t(`statusQuote.${s}`)
                    : t(`statusInvoice.${s}`)}
                </button>
              ))}
            </div>
          </div>

          {/* Ordenar */}
          <div className="px-4 py-4">
            <p className={sectionLabelClass}>{t("list.filters.sortBy")}</p>
            <select
              value={filters.sortBy ?? "date_desc"}
              onChange={(e) =>
                onFiltersChange({
                  sortBy: e.target.value as DocumentListFilters["sortBy"],
                })
              }
              className={inputClass}
            >
              <option value="date_desc">{t("list.sort.dateDesc")}</option>
              <option value="date_asc">{t("list.sort.dateAsc")}</option>
              <option value="number_asc">{t("list.sort.numberAsc")}</option>
              <option value="number_desc">{t("list.sort.numberDesc")}</option>
              <option value="amount_desc">{t("list.sort.amountDesc")}</option>
              <option value="amount_asc">{t("list.sort.amountAsc")}</option>
            </select>
          </div>
        </div>

        {/* Drawer footer */}
        <div className="px-4 py-3 border-t border-accent shrink-0">
          <button
            onClick={handleClear}
            className="w-full text-sm font-medium text-text-secondary/70 hover:text-text-primary transition-colors cursor-pointer py-1"
          >
            {t("list.filters.clearFilters")}
          </button>
        </div>
      </div>
    </>
  );
}
