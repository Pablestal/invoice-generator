import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { fmt, inputClass } from "../utils";

export interface QuoteOption {
  id: string;
  number: string;
  contactName: string | null;
  total: number;
}

export default function LinkedQuoteSelector({
  selected,
  onSelect,
  onClear,
  readonly,
  t,
}: {
  selected: QuoteOption | null;
  onSelect: (q: QuoteOption) => void;
  onClear: () => void;
  readonly: boolean;
  t: (k: string) => string;
}) {
  const [search, setSearch] = useState("");
  const [results, setResults] = useState<QuoteOption[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [loading, setLoading] = useState(false);
  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  function handleSearchChange(value: string) {
    setSearch(value);
    if (debounce.current) clearTimeout(debounce.current);

    if (!value.trim()) {
      setResults([]);
      setLoading(false);
      setShowDropdown(false);
      return;
    }

    setLoading(true);
    setShowDropdown(true);
    debounce.current = setTimeout(async () => {
      const q = value.trim();
      const { data } = await supabase
        .from("documents")
        .select("id, number, contact_name, total")
        .eq("type", "quote")
        .or(`number.ilike.%${q}%,contact_name.ilike.%${q}%`)
        .order("created_at", { ascending: false })
        .limit(10);

      setResults(
        (data ?? []).map((r) => ({
          id: r.id,
          number: r.number,
          contactName: r.contact_name ?? null,
          total: r.total,
        })),
      );
      setLoading(false);
    }, 300);
  }

  function handleSelect(q: QuoteOption) {
    onSelect(q);
    setSearch("");
    setResults([]);
    setShowDropdown(false);
  }

  const chip = (q: QuoteOption, showRemove: boolean) => (
    <div className={`${inputClass} flex items-center justify-between gap-2`}>
      <span>{q.number}</span>
      {showRemove && (
        <button
          type="button"
          onClick={onClear}
          className="text-text-secondary/40 hover:text-text-primary transition-colors cursor-pointer shrink-0"
        >
          <X size={13} />
        </button>
      )}
    </div>
  );

  return (
    <div ref={containerRef}>
      <p className="text-sm font-medium text-text-primary mb-0.5">
        {t("linkedQuote.label")}
        <span className="ml-1.5 text-xs font-normal text-text-secondary/50">
          {t("linkedQuote.optional")}
        </span>
      </p>

      {selected ? (
        <div className="mt-1">{chip(selected, !readonly)}</div>
      ) : (
        <div className="relative mt-1">
          <input
            className={inputClass}
            placeholder={t("linkedQuote.placeholder")}
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            onFocus={() => {
              if (results.length > 0) setShowDropdown(true);
            }}
          />
          {showDropdown && (
            <div className="absolute z-20 top-full left-0 right-0 bg-surface border border-accent rounded-b-xl shadow-lg overflow-hidden -mt-px">
              {loading ? (
                <p className="px-4 py-3 text-sm text-text-secondary/50">
                  {t("linkedQuote.searching")}
                </p>
              ) : results.length === 0 ? (
                <p className="px-4 py-3 text-sm text-text-secondary/50">
                  {t("linkedQuote.noResults")}
                </p>
              ) : (
                results.map((q) => (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => handleSelect(q)}
                    className="w-full flex flex-col px-4 py-2.5 hover:bg-background transition-colors cursor-pointer text-left"
                  >
                    <span className="font-semibold text-sm text-text-primary">{q.number}</span>
                    <span className="text-xs text-text-secondary/60 tabular-nums">{fmt(q.total)}</span>
                    {q.contactName && (
                      <span className="text-xs text-text-secondary/50 truncate">{q.contactName}</span>
                    )}
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
