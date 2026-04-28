import { Download, ArrowRightLeft } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { DocumentListItem } from "@/store/documentStore";
import StatusBadge from "./StatusBadge";


function formatCurrency(amount: number): string {
  return amount.toLocaleString("es-ES", {
    style: "currency",
    currency: "EUR",
  });
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("es-ES", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

interface Props {
  item: DocumentListItem;
  updatingStatus?: boolean;
  onStatusChange: (id: string, status: string) => void;
  onConvert: (id: string) => void;
  onRowClick: (id: string) => void;
}

export default function DocumentRow({
  item,
  updatingStatus,
  onStatusChange,
  onConvert,
  onRowClick,
}: Props) {
  const { t } = useTranslation("documents");

  const isCancelled =
    item.status === "cancelled" || item.status === "rejected";
  const canConvert =
    item.type === "quote" &&
    item.status === "accepted" &&
    !item.convertedToInvoiceId;



  return (
    <>
      {/* Desktop row */}
      <tr
        onClick={() => onRowClick(item.id)}
        className={`hidden md:table-row border-b border-accent/50 transition-opacity cursor-pointer hover:bg-background/60 ${isCancelled ? "opacity-40" : ""}`}
      >
        <td className="py-4 px-4">
          <span className="font-semibold text-sm text-text-primary font-mono">
            {item.number}
          </span>
        </td>

        <td className="py-4 px-4">
          <div className="flex items-center">
            <span className="text-sm text-text-primary truncate max-w-[180px]">
              {item.contactName ?? (
                <span className="text-text-secondary/50 italic">
                  {t("list.noClient")}
                </span>
              )}
            </span>
          </div>
        </td>

        <td className="py-4 px-4 text-sm text-text-secondary/70 whitespace-nowrap">
          {formatDate(item.issueDate)}
        </td>

        <td className="py-4 px-4 text-sm font-medium text-text-primary whitespace-nowrap">
          {formatCurrency(item.total)}
        </td>

        <td className="py-4 px-4" onClick={(e) => e.stopPropagation()}>
          <StatusBadge
            docType={item.type}
            status={item.status}
            updating={updatingStatus}
            onStatusChange={(s) => onStatusChange(item.id, s)}
          />
        </td>

        <td className="py-4 px-4" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center gap-2 justify-end">
            {canConvert && (
              <button
                disabled
                className="inline-flex items-center gap-1.5 text-xs font-medium text-text-secondary/40 border border-accent/40 rounded-lg px-2.5 py-1.5 whitespace-nowrap cursor-not-allowed"
              >
                <ArrowRightLeft size={12} />
                {t("list.convertToInvoice")}
              </button>
            )}
            <button
              disabled
              aria-label={t("list.downloadPdf")}
              className="w-8 h-8 flex items-center justify-center rounded-lg text-text-secondary/30 cursor-not-allowed"
            >
              <Download size={15} />
            </button>
          </div>
        </td>
      </tr>

      {/* Mobile card (hidden on md+) */}
      <tr
        onClick={() => onRowClick(item.id)}
        className={`md:hidden border-b border-accent/50 cursor-pointer active:bg-background/60 ${isCancelled ? "opacity-40" : ""}`}
      >
        <td colSpan={6} className="py-3 px-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-text-primary font-mono">
                  {item.number}
                </p>
                <p className="text-xs text-text-secondary/60 truncate">
                  {item.contactName ?? t("list.noClient")}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
              <div className="text-right">
                <p className="text-sm font-medium text-text-primary whitespace-nowrap">
                  {formatCurrency(item.total)}
                </p>
                <p className="text-xs text-text-secondary/50">
                  {formatDate(item.issueDate)}
                </p>
              </div>
              <StatusBadge
                docType={item.type}
                status={item.status}
                updating={updatingStatus}
                onStatusChange={(s) => onStatusChange(item.id, s)}
              />
            </div>
          </div>
        </td>
      </tr>
    </>
  );
}
