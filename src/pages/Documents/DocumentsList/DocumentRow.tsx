import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRightLeft, Copy, Download, Eye, FileText, MoreVertical, Pencil, Share2, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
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
  onDelete: (id: string) => void;
  onEdit: (id: string) => void;
  onPreviewPdf: (id: string) => void;
  onDownloadPdf: (id: string) => void;
  onDuplicate: (id: string) => void;
}

export default function DocumentRow({
  item,
  updatingStatus,
  onStatusChange,
  onConvert,
  onRowClick,
  onDelete,
  onEdit,
  onPreviewPdf,
  onDownloadPdf,
  onDuplicate,
}: Props) {
  const { t } = useTranslation("documents");
  const navigate = useNavigate();
  const [showMenu, setShowMenu] = useState(false);
  const [menuStyle, setMenuStyle] = useState<React.CSSProperties>({});
  const menuPortalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showMenu) return;
    function handleClick(e: MouseEvent) {
      if (menuPortalRef.current && !menuPortalRef.current.contains(e.target as Node)) {
        setShowMenu(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [showMenu]);

  function handleMenuToggle(e: React.MouseEvent<HTMLButtonElement>) {
    e.stopPropagation();
    e.preventDefault();
    if (showMenu) {
      setShowMenu(false);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const estimatedHeight = 360;
    const spaceBelow = window.innerHeight - rect.bottom;
    const style: React.CSSProperties = {
      position: "fixed",
      right: window.innerWidth - rect.right,
      width: 208,
      zIndex: 9999,
    };
    if (spaceBelow < estimatedHeight) {
      style.bottom = window.innerHeight - rect.top + 4;
    } else {
      style.top = rect.bottom + 4;
    }
    setMenuStyle(style);
    setShowMenu(true);
  }

  const isCancelled = item.status === "cancelled" || item.status === "rejected";
  const isDraft = item.status === "draft";
  const canConvert =
    item.type === "quote" &&
    item.status === "accepted" &&
    !item.convertedToInvoiceId;
  const isConverted =
    item.type === "quote" && item.status === "converted" && !!item.convertedToInvoiceId;
  const hasOriginQuote = item.type === "invoice" && !!item.originQuoteId;

  const menuPortal = showMenu
    ? createPortal(
        <div
          ref={menuPortalRef}
          style={menuStyle}
          className="bg-surface border border-accent rounded-2xl shadow-lg overflow-hidden"
        >
          {isDraft && (
            <button
              onClick={() => { setShowMenu(false); onEdit(item.id); }}
              className="w-full flex items-center gap-3 px-4 py-3 text-sm text-text-primary hover:bg-background transition-colors cursor-pointer"
            >
              <Pencil size={15} />
              {t("detail.edit")}
            </button>
          )}
          <button
            onClick={() => { setShowMenu(false); onPreviewPdf(item.id); }}
            className="w-full flex items-center gap-3 px-4 py-3 text-sm text-text-primary hover:bg-background transition-colors cursor-pointer"
          >
            <Eye size={15} />
            {t("detail.previewPdf")}
          </button>
          <button
            onClick={() => { setShowMenu(false); onDownloadPdf(item.id); }}
            className="w-full flex items-center gap-3 px-4 py-3 text-sm text-text-primary hover:bg-background transition-colors cursor-pointer"
          >
            <Download size={15} />
            {t("detail.downloadPdf")}
          </button>
          <button
            disabled
            className="w-full flex items-center gap-3 px-4 py-3 text-sm text-text-secondary/40 cursor-not-allowed"
          >
            <Share2 size={15} />
            {t("detail.share")}
          </button>
          <button
            onClick={() => { setShowMenu(false); onDuplicate(item.id); }}
            className="w-full flex items-center gap-3 px-4 py-3 text-sm text-text-primary hover:bg-background transition-colors cursor-pointer"
          >
            <Copy size={15} />
            {t("detail.duplicate")}
          </button>
          {canConvert && (
            <button
              onClick={() => { setShowMenu(false); onConvert(item.id); }}
              className="w-full flex items-center gap-3 px-4 py-3 text-sm text-text-primary hover:bg-background transition-colors cursor-pointer"
            >
              <ArrowRightLeft size={15} />
              {t("detail.convertToInvoice")}
            </button>
          )}
          {isConverted && (
            <button
              onClick={() => { setShowMenu(false); navigate(`/documents/${item.convertedToInvoiceId}`); }}
              className="w-full flex items-center gap-3 px-4 py-3 text-sm text-[#4338CA] hover:bg-[#EEF2FF] transition-colors cursor-pointer"
            >
              <FileText size={15} />
              {t("detail.viewLinkedInvoice")}
            </button>
          )}
          {hasOriginQuote && (
            <button
              onClick={() => { setShowMenu(false); navigate(`/documents/${item.originQuoteId}`); }}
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
                onClick={() => { setShowMenu(false); onDelete(item.id); }}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm text-[#B91C1C] hover:bg-red-50 transition-colors cursor-pointer"
              >
                <Trash2 size={15} />
                {t("detail.delete")}
              </button>
            </>
          )}
        </div>,
        document.body
      )
    : null;

  return (
    <>
      {menuPortal}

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
          <span className="text-sm text-text-primary truncate max-w-[180px]">
            {item.contactName ?? (
              <span className="text-text-secondary/50 italic">
                {t("list.noClient")}
              </span>
            )}
          </span>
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
          <div className="flex justify-end">
            <button
              onMouseDown={handleMenuToggle}
              className="p-1.5 rounded-lg text-text-secondary/40 hover:text-text-primary hover:bg-accent/20 transition-colors cursor-pointer"
            >
              <MoreVertical size={16} />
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
              <button
                onMouseDown={handleMenuToggle}
                className="w-8 h-8 flex items-center justify-center rounded-lg text-text-secondary/40 hover:text-text-primary hover:bg-accent/20 transition-colors cursor-pointer"
              >
                <MoreVertical size={16} />
              </button>
            </div>
          </div>
        </td>
      </tr>
    </>
  );
}
