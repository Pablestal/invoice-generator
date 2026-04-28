import type { DocumentType } from "@/types/document";
import Field from "./Field";
import { inputClass } from "../utils";

export default function DocumentHeader({
  docType,
  number,
  issueDate,
  errors,
  onDocTypeChange,
  onNumberChange,
  onIssueDateChange,
  t,
}: {
  docType: DocumentType;
  number: string;
  issueDate: string;
  errors: Record<string, string>;
  onDocTypeChange: (type: DocumentType) => void;
  onNumberChange: (value: string) => void;
  onIssueDateChange: (value: string) => void;
  t: (k: string) => string;
}) {
  return (
    <>
      {/* Document type toggle */}
      <div className="bg-surface rounded-xl border border-accent p-4 sm:p-6">
        <p className="text-xs font-medium text-text-secondary/50 uppercase tracking-wide mb-3">
          {t("type")}
        </p>
        <div className="flex rounded-lg border border-accent overflow-hidden w-fit">
          {(["invoice", "quote"] as const).map((tp) => (
            <button
              key={tp}
              type="button"
              onClick={() => onDocTypeChange(tp)}
              className={`px-5 py-2 text-sm font-medium transition-colors cursor-pointer ${
                docType === tp
                  ? "bg-text-primary text-surface"
                  : "bg-surface text-text-secondary/60 hover:bg-background"
              }`}
            >
              {t(tp)}
            </button>
          ))}
        </div>
      </div>

      {/* Number + date */}
      <div className="bg-surface rounded-xl border border-accent p-4 sm:p-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label={t("number")} error={errors.number}>
            <input
              className={`${inputClass} ${errors.number ? "border-red-400 focus:ring-red-400/20" : ""}`}
              value={number}
              onChange={(e) => onNumberChange(e.target.value)}
            />
          </Field>
          <Field label={t("issueDate")} error={errors.issueDate}>
            <input
              className={`${inputClass} ${errors.issueDate ? "border-red-400 focus:ring-red-400/20" : ""}`}
              type="date"
              value={issueDate}
              onChange={(e) => onIssueDateChange(e.target.value)}
            />
          </Field>
        </div>
      </div>
    </>
  );
}
