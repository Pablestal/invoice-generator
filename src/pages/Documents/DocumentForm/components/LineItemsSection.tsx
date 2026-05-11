import { Plus, Trash2 } from "lucide-react";
import type { LineFormItem } from "@/store/documentStore";
import PriceInput from "./PriceInput";
import { calcLineTotal, fmt } from "../utils";

interface LineErrs {
  concept?: string;
  quantity?: string;
}

function MobileLineCard({
  line,
  onChange,
  onDelete,
  canDelete,
  lineErrs,
  t,
}: {
  line: LineFormItem;
  onChange: (updated: LineFormItem) => void;
  onDelete: () => void;
  canDelete: boolean;
  lineErrs?: LineErrs;
  t: (k: string) => string;
}) {
  function update(patch: Partial<LineFormItem>) {
    const next = { ...line, ...patch };
    next.total = calcLineTotal(next.quantity, next.unitPrice);
    onChange(next);
  }

  const hasErr = !!(lineErrs?.concept || lineErrs?.quantity);
  const fieldInput =
    "w-full bg-transparent text-sm text-text-primary focus:outline-none tabular-nums";

  return (
    <div
      className={`px-4 py-3 border-b border-accent/30 last:border-b-0 ${
        hasErr ? "border-l-2 border-l-red-400 pl-3" : ""
      }`}
    >
      {/* Concept */}
      <div className="mb-3">
        <p className="text-[10px] font-semibold text-text-secondary/50 uppercase tracking-wide mb-1">
          {t("lines.concept")}
        </p>
        <textarea
          className={`w-full bg-transparent text-sm text-text-primary focus:outline-none resize-none overflow-hidden leading-snug ${
            lineErrs?.concept ? "placeholder:text-red-400" : ""
          }`}
          rows={1}
          value={line.concept}
          maxLength={150}
          placeholder={t("lines.conceptPlaceholder")}
          onChange={(e) => {
            e.target.style.height = "auto";
            e.target.style.height = `${e.target.scrollHeight}px`;
            update({ concept: e.target.value });
          }}
          onFocus={(e) => {
            e.target.style.height = "auto";
            e.target.style.height = `${e.target.scrollHeight}px`;
          }}
        />
      </div>

      {/* Qty / Price / Total */}
      <div className="grid grid-cols-3 gap-3 items-end">
        <div>
          <p className="text-[10px] font-semibold text-text-secondary/50 uppercase tracking-wide mb-1">
            {t("lines.quantity")}
          </p>
          <input
            className={`${fieldInput} ${lineErrs?.quantity ? "text-red-500" : ""}`}
            type="number"
            min="0"
            step="1"
            value={line.quantity || ""}
            onChange={(e) =>
              update({ quantity: parseFloat(e.target.value) || 0 })
            }
          />
        </div>
        <div>
          <p className="text-[10px] font-semibold text-text-secondary/50 uppercase tracking-wide mb-1">
            {t("lines.unitPrice")}
          </p>
          <PriceInput
            className={fieldInput}
            value={line.unitPrice}
            onChange={(v) => update({ unitPrice: v })}
          />
        </div>
        <div className="flex items-end justify-between">
          <div>
            <p className="text-[10px] font-semibold text-text-secondary/50 uppercase tracking-wide mb-1">
              {t("lines.total")}
            </p>
            <p className="text-sm font-semibold text-text-primary tabular-nums">
              {fmt(line.total)}
            </p>
          </div>
          {canDelete && (
            <button
              type="button"
              onClick={onDelete}
              className="text-text-secondary/30 hover:text-red-500 transition-colors cursor-pointer pb-0.5"
            >
              <Trash2 size={13} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function LineRow({
  line,
  onChange,
  onDelete,
  canDelete,
  lineErrs,
  t,
}: {
  line: LineFormItem;
  onChange: (updated: LineFormItem) => void;
  onDelete: () => void;
  canDelete: boolean;
  lineErrs?: LineErrs;
  t: (k: string) => string;
}) {
  function update(patch: Partial<LineFormItem>) {
    const next = { ...line, ...patch };
    next.total = calcLineTotal(next.quantity, next.unitPrice);
    onChange(next);
  }

  const hasErr = !!(lineErrs?.concept || lineErrs?.quantity);
  const cellInput =
    "w-full border-0 bg-transparent text-sm text-text-primary focus:outline-none text-right tabular-nums placeholder:text-text-secondary/30";
  const conceptInput =
    "w-full border-0 bg-transparent text-sm text-text-primary focus:outline-none placeholder:text-text-secondary/30";

  return (
    <tr
      className={`border-b border-accent/30 last:border-b-0 group ${
        hasErr ? "bg-red-50/60" : ""
      }`}
    >
      {/* Quantity */}
      <td className="px-3 py-2.5 w-20 align-top">
        <input
          className={`${cellInput} ${lineErrs?.quantity ? "text-red-500" : ""}`}
          type="number"
          min="0"
          step="1"
          value={line.quantity || ""}
          onChange={(e) =>
            update({ quantity: parseFloat(e.target.value) || 0 })
          }
          onBlur={(e) => {
            if (!e.target.value || parseFloat(e.target.value) === 0) {
              update({ quantity: 1 });
            }
          }}
        />
      </td>
      {/* Concept */}
      <td className="px-3 py-2.5 align-top">
        <textarea
          className={`${conceptInput} resize-none overflow-hidden leading-snug ${lineErrs?.concept ? "border-b border-red-400" : ""}`}
          rows={1}
          value={line.concept}
          maxLength={150}
          placeholder={t("lines.conceptPlaceholder")}
          onChange={(e) => {
            e.target.style.height = "auto";
            e.target.style.height = `${e.target.scrollHeight}px`;
            update({ concept: e.target.value });
          }}
          onFocus={(e) => {
            e.target.style.height = "auto";
            e.target.style.height = `${e.target.scrollHeight}px`;
          }}
        />
      </td>
      {/* Unit price */}
      <td className="px-3 py-2.5 w-28 align-top">
        <PriceInput
          className={cellInput}
          value={line.unitPrice}
          onChange={(v) => update({ unitPrice: v })}
        />
      </td>
      {/* Total */}
      <td className="px-3 py-2.5 w-28 text-right text-sm font-medium text-text-primary tabular-nums align-top">
        {fmt(line.total)}
      </td>
      {/* Delete */}
      <td className="px-3 py-2.5 w-10 align-top">
        {canDelete && (
          <button
            type="button"
            onClick={onDelete}
            className="text-text-secondary/30 hover:text-red-500 transition-colors cursor-pointer opacity-0 group-hover:opacity-100"
            aria-label={t("lines.conceptPlaceholder")}
          >
            <Trash2 size={14} />
          </button>
        )}
      </td>
    </tr>
  );
}

export default function LineItemsSection({
  lines,
  errors,
  onUpdateLine,
  onDeleteLine,
  onAddLine,
  t,
}: {
  lines: LineFormItem[];
  errors: Record<string, string>;
  onUpdateLine: (idx: number, updated: LineFormItem) => void;
  onDeleteLine: (idx: number) => void;
  onAddLine: () => void;
  t: (k: string) => string;
}) {
  return (
    <div className="bg-surface rounded-xl border border-accent overflow-hidden">
      <div className="px-4 sm:px-6 py-4 border-b border-accent/50">
        <p className="text-xs font-medium text-text-secondary/50 uppercase tracking-wide">
          {t("lines.title")}
        </p>
      </div>

      {/* Mobile: cards */}
      <div className="md:hidden">
        {lines.map((line, idx) => (
          <MobileLineCard
            key={line._id}
            line={line}
            onChange={(updated) => onUpdateLine(idx, updated)}
            onDelete={() => onDeleteLine(idx)}
            canDelete={lines.length > 1}
            lineErrs={{
              concept: errors[`line_${idx}_concept`],
              quantity: errors[`line_${idx}_quantity`],
            }}
            t={t}
          />
        ))}
      </div>

      {/* Desktop: table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-background/60 border-b border-accent/40">
              <th className="px-3 py-2.5 text-right text-xs font-medium text-text-secondary/50 uppercase tracking-wide w-20">
                {t("lines.quantity")}
              </th>
              <th className="px-3 py-2.5 text-left text-xs font-medium text-text-secondary/50 uppercase tracking-wide">
                {t("lines.concept")}
              </th>
              <th className="px-3 py-2.5 text-right text-xs font-medium text-text-secondary/50 uppercase tracking-wide w-28">
                {t("lines.unitPrice")}
              </th>
              <th className="px-3 py-2.5 text-right text-xs font-medium text-text-secondary/50 uppercase tracking-wide w-28">
                {t("lines.total")}
              </th>
              <th className="w-10" />
            </tr>
          </thead>
          <tbody>
            {lines.map((line, idx) => (
              <LineRow
                key={line._id}
                line={line}
                onChange={(updated) => onUpdateLine(idx, updated)}
                onDelete={() => onDeleteLine(idx)}
                canDelete={lines.length > 1}
                lineErrs={{
                  concept: errors[`line_${idx}_concept`],
                  quantity: errors[`line_${idx}_quantity`],
                }}
                t={t}
              />
            ))}
          </tbody>
        </table>
      </div>

      <div className="px-4 sm:px-6 py-3 border-t border-accent/30">
        {(() => {
          const msgs = Array.from(
            new Set(
              [
                errors.lines,
                ...lines.flatMap((_, i) => [
                  errors[`line_${i}_concept`],
                  errors[`line_${i}_unitPrice`],
                ]),
              ].filter(Boolean) as string[],
            ),
          );
          return msgs.length > 0 ? (
            <div className="flex flex-col gap-0.5 mb-2">
              {msgs.map((msg) => (
                <p key={msg} className="text-xs text-red-500">
                  {msg}
                </p>
              ))}
            </div>
          ) : null;
        })()}
        <button
          type="button"
          onClick={onAddLine}
          disabled={lines.length >= 100}
          className="inline-flex items-center gap-1.5 text-sm text-text-secondary/60 hover:text-text-primary transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Plus size={14} />
          {t("lines.addLine")}
        </button>
      </div>
    </div>
  );
}
