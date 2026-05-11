import { Camera, X, Loader2, Info, AlertCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useGeminiExtract } from "../hooks/useGeminiExtract";
import type { GeminiExtracted } from "../hooks/useGeminiExtract";
import type { Contact } from "@/types/contact";

export default function FillFromImageButton({
  onFill,
}: {
  onFill: (
    extracted: GeminiExtracted,
    contacts: Contact[],
  ) => { message: string; type: "info" | "error" };
}) {
  const { t } = useTranslation("documents");

  const gemini = useGeminiExtract(onFill);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3 flex-wrap">
        <button
          type="button"
          onClick={gemini.imageFile ? gemini.handleExtract : gemini.triggerFilePicker}
          disabled={gemini.extracting}
          className="inline-flex items-center gap-2 text-sm font-medium border border-accent rounded-lg px-3 py-1.5 bg-surface hover:bg-background transition-colors text-text-primary disabled:opacity-60 cursor-pointer"
        >
          {gemini.extracting ? (
            <>
              <Loader2 size={14} className="animate-spin" />
              {t("gemini.extracting")}
            </>
          ) : (
            <>
              <Camera size={14} />
              {gemini.imageFile ? t("gemini.extractButton") : t("gemini.button")}
            </>
          )}
        </button>

        {gemini.imageFile && !gemini.extracting && (
          <button
            type="button"
            onClick={gemini.clearImage}
            className="inline-flex items-center gap-1 text-xs text-text-secondary/60 hover:text-text-primary transition-colors cursor-pointer"
          >
            <X size={13} />
            {t("gemini.changeImage")}
          </button>
        )}

        {gemini.imageFile && !gemini.extracting && (
          <button
            type="button"
            onClick={gemini.triggerFilePicker}
            className="text-xs text-text-secondary/50 hover:text-text-primary transition-colors cursor-pointer underline underline-offset-2"
          >
            {t("gemini.selectDifferent")}
          </button>
        )}
      </div>

      {gemini.imagePreview && (
        <div className="relative w-fit">
          <img
            src={gemini.imagePreview}
            alt="preview"
            className="h-24 w-auto rounded-lg border border-accent object-cover"
          />
          {!gemini.extracting && (
            <button
              type="button"
              onClick={gemini.clearImage}
              className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-text-primary text-surface flex items-center justify-center hover:opacity-80 transition-opacity cursor-pointer"
            >
              <X size={11} />
            </button>
          )}
        </div>
      )}

      {gemini.message && (
        <div
          className={`flex items-start gap-2 text-xs rounded-lg px-3 py-2.5 ${
            gemini.messageType === "error"
              ? "bg-red-50 text-red-600 border border-red-200"
              : "bg-blue-50 text-blue-700 border border-blue-200"
          }`}
        >
          {gemini.messageType === "error" ? (
            <AlertCircle size={13} className="shrink-0 mt-0.5" />
          ) : (
            <Info size={13} className="shrink-0 mt-0.5" />
          )}
          <span>{gemini.message}</span>
        </div>
      )}

      <input
        ref={gemini.fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        capture="environment"
        className="hidden"
        onChange={gemini.handleFileChange}
      />
    </div>
  );
}
