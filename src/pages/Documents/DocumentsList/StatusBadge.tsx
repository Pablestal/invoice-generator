import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import type { DocumentType } from "@/types/document";

const QUOTE_STATUSES = ["draft", "sent", "accepted", "rejected"] as const;
const INVOICE_STATUSES = ["draft", "sent", "paid", "cancelled"] as const;

function statusColor(status: string): string {
  switch (status) {
    case "accepted":
    case "paid":
      return "bg-[#DCFCE7] text-[#15803D]";
    case "sent":
      return "bg-[#DBEAFE] text-[#1D4ED8]";
    case "rejected":
    case "cancelled":
      return "bg-[#FEE2E2] text-[#B91C1C]";
    default:
      return "bg-[#E8E9EB] text-[#6B7280]";
  }
}

interface Props {
  docType: DocumentType;
  status: string;
  onStatusChange: (status: string) => void;
  updating?: boolean;
}

export default function StatusBadge({
  docType,
  status,
  onStatusChange,
  updating,
}: Props) {
  const { t } = useTranslation("documents");
  const [open, setOpen] = useState(false);
  const [dropdownPos, setDropdownPos] = useState({ top: 0, left: 0, width: 0 });
  const buttonRef = useRef<HTMLButtonElement>(null);

  const statuses = docType === "quote" ? QUOTE_STATUSES : INVOICE_STATUSES;
  const ns = docType === "quote" ? "statusQuote" : "statusInvoice";

  function label(s: string) {
    return t(`${ns}.${s}`);
  }

  function openDropdown(e: React.MouseEvent) {
    e.stopPropagation();
    if (!buttonRef.current) return;
    const rect = buttonRef.current.getBoundingClientRect();
    const dropdownWidth = rect.width + 40;
    setDropdownPos({
      top: rect.bottom + 4,
      left: rect.left + rect.width / 2 - dropdownWidth / 2,
      width: dropdownWidth,
    });
    setOpen((v) => !v);
  }

  useEffect(() => {
    if (!open) return;
    function handleClose(e: MouseEvent) {
      const target = e.target as Node;
      if (buttonRef.current?.contains(target)) return;
      setOpen(false);
    }
    document.addEventListener("mousedown", handleClose);
    return () => document.removeEventListener("mousedown", handleClose);
  }, [open]);

  return (
    <>
      <button
        ref={buttonRef}
        onClick={openDropdown}
        disabled={updating}
        className={`inline-flex items-center px-2.5 py-1 rounded text-[11px] font-semibold tracking-wide uppercase cursor-pointer transition-opacity ${statusColor(status)} ${updating ? "opacity-50 cursor-not-allowed" : "hover:opacity-80"}`}
      >
        {label(status)}
      </button>

      {open &&
        createPortal(
          <div
            style={{ top: dropdownPos.top, left: dropdownPos.left, width: dropdownPos.width }}
            className="fixed z-[9999] bg-surface border border-accent rounded-xl shadow-md py-1"
          >
            {statuses.map((s) => (
              <button
                key={s}
                onMouseDown={(e) => {
                  e.stopPropagation();
                  onStatusChange(s);
                  setOpen(false);
                }}
                className={`w-full flex items-center px-2.5 py-1.5 hover:bg-background transition-colors cursor-pointer ${s === status ? "opacity-100" : "opacity-60 hover:opacity-100"}`}
              >
                <span className={`inline-flex items-center px-2.5 py-1 rounded text-[11px] font-semibold tracking-wide uppercase w-full justify-center ${statusColor(s)}`}>
                  {label(s)}
                </span>
              </button>
            ))}
          </div>,
          document.body
        )}
    </>
  );
}
