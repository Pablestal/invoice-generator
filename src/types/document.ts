import type { Contact } from "./contact";

export type DocumentType = "quote" | "invoice";
export type QuoteStatus = "draft" | "sent" | "accepted" | "rejected";
export type InvoiceStatus = "draft" | "sent" | "paid" | "cancelled";

export interface LineItem {
  id: string;
  quantity: number;
  concept: string;
  unitPrice: number;
  discount: number;
  total: number;
}

/**
 * A quote or invoice document.
 *
 * Business rules:
 * - Documents with status !== 'draft' cannot be edited or deleted, only cancelled.
 * - issuedAt is set automatically when status first changes away from 'draft' and is immutable after.
 *
 * Company data (logo, tax rate, prefixes, bank details, etc.) is stored in
 * Supabase auth user_metadata — not in this interface.
 *
 * Verifactu fields (hash, previousHash, verifactuStatus) are prepared for
 * future implementation and should not be set by application code yet.
 */
export interface Document {
  id: string;
  type: DocumentType;
  number: string;
  contact: Contact;
  issueDate: string;
  /** Set automatically on first status transition away from 'draft'. Immutable thereafter. */
  issuedAt?: string;
  lines: LineItem[];
  subtotal: number;
  taxAmount: number;
  total: number;
  notes: string;
  iban: string;
  status: QuoteStatus | InvoiceStatus;
  originQuoteId?: string;
  convertedToInvoiceId?: string;
  hash?: string;
  previousHash?: string;
  verifactuStatus?: "pending" | "sent" | "accepted" | "rejected";
}
