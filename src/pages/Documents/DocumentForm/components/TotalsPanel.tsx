import { inputClass, fmt } from "../utils";

export default function TotalsPanel({
  notes,
  discountPercent,
  lineSubtotal,
  discountAmount,
  subtotal,
  taxAmount,
  total,
  taxRate,
  onNotesChange,
  onDiscountChange,
  t,
}: {
  notes: string;
  discountPercent: number;
  lineSubtotal: number;
  discountAmount: number;
  subtotal: number;
  taxAmount: number;
  total: number;
  taxRate: number;
  onNotesChange: (v: string) => void;
  onDiscountChange: (v: number) => void;
  t: (k: string, opts?: Record<string, unknown>) => string;
}) {
  return (
    <div className="flex flex-wrap gap-5 items-start [&>*]:flex-1 [&>*]:min-w-[300px]">
      {/* Notes */}
      <div className="bg-surface rounded-xl border border-accent p-4 sm:p-6">
        <label className="block text-xs font-medium text-text-secondary/50 uppercase tracking-wide mb-3">
          {t("notes")}
        </label>
        <textarea
          className={`${inputClass} resize-none`}
          rows={4}
          value={notes}
          placeholder={t("notesPlaceholder")}
          onChange={(e) => onNotesChange(e.target.value)}
        />
      </div>

      {/* Totals */}
      <div className="bg-surface rounded-xl border border-accent p-4 sm:p-6">
        <dl className="space-y-2">
          <div className="flex justify-between text-sm">
            <dt className="text-text-secondary/60">{t("totals.subtotal")}</dt>
            <dd className="font-medium text-text-primary tabular-nums">
              {fmt(lineSubtotal)}
            </dd>
          </div>
          <div className="flex items-center justify-between text-sm">
            <dt className="text-text-secondary/60 flex items-center gap-2">
              {t("totals.discountLabel")}
              <span className="inline-flex items-center gap-1">
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="1"
                  value={discountPercent || ""}
                  placeholder="0"
                  onChange={(e) =>
                    onDiscountChange(
                      Math.min(
                        100,
                        Math.max(0, parseFloat(e.target.value) || 0),
                      ),
                    )
                  }
                  className="w-14 border border-accent rounded px-2 py-0.5 text-sm text-right bg-background text-text-primary focus:outline-none focus:ring-1 focus:ring-text-primary/20 tabular-nums"
                />
                <span className="text-text-secondary/50">%</span>
              </span>
            </dt>
            <dd className="font-medium text-text-primary tabular-nums">
              {discountAmount > 0 ? `− ${fmt(discountAmount)}` : fmt(0)}
            </dd>
          </div>
          {discountAmount > 0 && (
            <div className="flex justify-between text-sm">
              <dt className="text-text-secondary/60">{t("totals.base")}</dt>
              <dd className="font-medium text-text-primary tabular-nums">
                {fmt(subtotal)}
              </dd>
            </div>
          )}
          <div className="flex justify-between text-sm">
            <dt className="text-text-secondary/60">
              {t("totals.tax", { rate: taxRate })}
            </dt>
            <dd className="font-medium text-text-primary tabular-nums">
              {fmt(taxAmount)}
            </dd>
          </div>
          <div className="flex justify-between text-base font-semibold pt-2 border-t border-accent/40">
            <dt className="text-text-primary">{t("totals.total")}</dt>
            <dd className="text-text-primary tabular-nums">{fmt(total)}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
