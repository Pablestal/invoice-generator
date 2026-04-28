import { create } from "zustand";
import type { DocumentType } from "../types/document";
import { supabase } from "@/lib/supabase";

export interface LineFormItem {
  _id: string;
  quantity: number;
  concept: string;
  unitPrice: number;
  total: number;
}

export interface DocumentFormInput {
  type: DocumentType;
  number: string;
  contactId: string;
  issueDate: string;
  lines: LineFormItem[];
  discountPercent: number;
  discountAmount: number;
  subtotal: number;
  taxAmount: number;
  total: number;
  notes: string;
  iban: string;
}

export interface RawDocument {
  id: string;
  type: DocumentType;
  number: string;
  contact_id: string;
  issue_date: string;
  issued_at?: string;
  discount: number;
  subtotal: number;
  tax_amount: number;
  total: number;
  notes: string;
  iban: string;
  status: string;
  origin_quote_id?: string;
  converted_to_invoice_id?: string;
  user_id: string;
  created_at: string;
  updated_at: string;
}

export interface RawLine {
  id: string;
  document_id: string;
  position: number;
  quantity: number;
  concept: string;
  unit_price: number;
  total: number;
}

export interface DocumentListItem {
  id: string;
  type: DocumentType;
  number: string;
  contactId: string | null;
  contactName: string | null;
  issueDate: string;
  total: number;
  status: string;
  convertedToInvoiceId?: string | null;
  originQuoteId?: string | null;
}

export interface DocumentListFilters {
  type?: DocumentType;
  status?: string;
  search?: string;
  dateFrom?: string;
  dateTo?: string;
  amountMin?: number;
  amountMax?: number;
  sortBy?:
    | "date_desc" | "date_asc"
    | "amount_desc" | "amount_asc"
    | "number_asc" | "number_desc"
    | "client_asc" | "client_desc"
    | "status_asc" | "status_desc";
  contactId?: string;
}

interface DocumentState {
  generateNumber: (type: DocumentType, prefix: string) => Promise<string>;
  fetchDocument: (id: string) => Promise<{ doc: RawDocument; lines: RawLine[] } | null>;
  createDocument: (data: DocumentFormInput) => Promise<string>;
  updateDocument: (id: string, data: DocumentFormInput) => Promise<void>;
  fetchDocuments: (
    filters: DocumentListFilters,
    offset: number,
    limit: number
  ) => Promise<{ items: DocumentListItem[]; hasMore: boolean }>;
  updateDocumentStatus: (id: string, status: string) => Promise<void>;
  convertQuoteToInvoice: (quoteId: string) => Promise<string>;
}

export const useDocumentStore = create<DocumentState>(() => ({
  generateNumber: async (type, prefix) => {
    const year = new Date().getFullYear();
    const pattern = `${prefix}-${year}-`;

    const { data } = await supabase
      .from("documents")
      .select("number")
      .eq("type", type)
      .like("number", `${pattern}%`)
      .order("number", { ascending: false })
      .limit(1);

    let seq = 1;
    if (data?.length) {
      const seqStr = data[0].number.slice(pattern.length);
      const parsed = parseInt(seqStr, 10);
      if (!isNaN(parsed)) seq = parsed + 1;
    }

    return `${pattern}${String(seq).padStart(4, "0")}`;
  },

  fetchDocument: async (id) => {
    const [docRes, linesRes] = await Promise.all([
      supabase.from("documents").select("*").eq("id", id).single(),
      supabase
        .from("document_lines")
        .select("*")
        .eq("document_id", id)
        .order("position"),
    ]);
    if (docRes.error || !docRes.data) return null;
    return {
      doc: docRes.data as RawDocument,
      lines: (linesRes.data ?? []) as RawLine[],
    };
  },

  createDocument: async (data) => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw new Error("Not authenticated");

    const { data: doc, error: docErr } = await supabase
      .from("documents")
      .insert({
        type: data.type,
        number: data.number,
        contact_id: data.contactId,
        issue_date: data.issueDate,
        discount: data.discountPercent,
        subtotal: data.subtotal,
        tax_amount: data.taxAmount,
        total: data.total,
        notes: data.notes,
        iban: data.iban,
        status: "draft",
        user_id: user.id,
      })
      .select()
      .single();

    if (docErr) throw new Error(docErr.message);

    const lineRows = data.lines.map((l, i) => ({
      document_id: doc.id,
      position: i + 1,
      quantity: l.quantity,
      concept: l.concept,
      unit_price: l.unitPrice,
      total: l.total,
    }));

    const { error: linesErr } = await supabase
      .from("document_lines")
      .insert(lineRows);

    if (linesErr) throw new Error(linesErr.message);

    return doc.id as string;
  },

  updateDocument: async (id, data) => {
    const { error: docErr } = await supabase
      .from("documents")
      .update({
        type: data.type,
        number: data.number,
        contact_id: data.contactId,
        issue_date: data.issueDate,
        discount: data.discountPercent,
        subtotal: data.subtotal,
        tax_amount: data.taxAmount,
        total: data.total,
        notes: data.notes,
        iban: data.iban,
      })
      .eq("id", id);

    if (docErr) throw new Error(docErr.message);

    await supabase.from("document_lines").delete().eq("document_id", id);

    const lineRows = data.lines.map((l, i) => ({
      document_id: id,
      position: i + 1,
      quantity: l.quantity,
      concept: l.concept,
      unit_price: l.unitPrice,
      total: l.total,
    }));

    const { error: linesErr } = await supabase
      .from("document_lines")
      .insert(lineRows);

    if (linesErr) throw new Error(linesErr.message);
  },

  fetchDocuments: async (filters, offset, limit) => {
    let query = supabase
      .from("documents")
      .select(
        "id, type, number, contact_id, issue_date, total, status, converted_to_invoice_id, origin_quote_id, contacts(name)"
      );

    if (filters.type) query = query.eq("type", filters.type);
    if (filters.status) query = query.eq("status", filters.status);
    if (filters.dateFrom) query = query.gte("issue_date", filters.dateFrom);
    if (filters.dateTo) query = query.lte("issue_date", filters.dateTo);
    if (filters.amountMin != null) query = query.gte("total", filters.amountMin);
    if (filters.amountMax != null) query = query.lte("total", filters.amountMax);
    if (filters.contactId) query = query.eq("contact_id", filters.contactId);
    if (filters.search) {
      query = query.or(
        `number.ilike.%${filters.search}%,contacts.name.ilike.%${filters.search}%`
      );
    }

    type SortSpec = { column: string; ascending: boolean; foreignTable?: string };
    const sortMap: Record<string, SortSpec> = {
      date_desc:   { column: "issue_date", ascending: false },
      date_asc:    { column: "issue_date", ascending: true },
      amount_desc: { column: "total",      ascending: false },
      amount_asc:  { column: "total",      ascending: true },
      number_asc:  { column: "number",     ascending: true },
      number_desc: { column: "number",     ascending: false },
      client_asc:  { column: "name",       ascending: true,  foreignTable: "contacts" },
      client_desc: { column: "name",       ascending: false, foreignTable: "contacts" },
      status_asc:  { column: "status",     ascending: true },
      status_desc: { column: "status",     ascending: false },
    };
    const sort: SortSpec = sortMap[filters.sortBy ?? "date_desc"] ?? sortMap["date_desc"];

    query = query
      .order(sort.column, { ascending: sort.ascending, ...(sort.foreignTable ? { foreignTable: sort.foreignTable } : {}) })
      .range(offset, offset + limit - 1);

    const { data, error } = await query;
    if (error) throw new Error(error.message);

    const items: DocumentListItem[] = (data ?? []).map((row: any) => ({
      id: row.id,
      type: row.type as DocumentType,
      number: row.number,
      contactId: row.contact_id ?? null,
      contactName: row.contacts?.name ?? null,
      issueDate: row.issue_date,
      total: row.total,
      status: row.status,
      convertedToInvoiceId: row.converted_to_invoice_id ?? null,
      originQuoteId: row.origin_quote_id ?? null,
    }));

    return { items, hasMore: items.length === limit };
  },

  updateDocumentStatus: async (id, status) => {
    const { error } = await supabase
      .from("documents")
      .update({ status })
      .eq("id", id);
    if (error) throw new Error(error.message);
  },

  convertQuoteToInvoice: async (quoteId) => {
    const store = useDocumentStore.getState();

    const result = await store.fetchDocument(quoteId);
    if (!result) throw new Error("Quote not found");
    const { doc, lines } = result;

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw new Error("Not authenticated");

    const prefix =
      (user.user_metadata?.company_invoice_prefix as string | undefined) ?? "F";
    const number = await store.generateNumber("invoice", prefix);

    const { data: newDoc, error: docErr } = await supabase
      .from("documents")
      .insert({
        type: "invoice",
        number,
        contact_id: doc.contact_id,
        issue_date: doc.issue_date,
        discount: doc.discount,
        subtotal: doc.subtotal,
        tax_amount: doc.tax_amount,
        total: doc.total,
        notes: doc.notes,
        iban: doc.iban,
        status: "draft",
        origin_quote_id: quoteId,
        user_id: user.id,
      })
      .select()
      .single();

    if (docErr) throw new Error(docErr.message);

    const lineRows = lines.map((l, i) => ({
      document_id: newDoc.id,
      position: i + 1,
      quantity: l.quantity,
      concept: l.concept,
      unit_price: l.unit_price,
      total: l.total,
    }));

    const { error: linesErr } = await supabase
      .from("document_lines")
      .insert(lineRows);
    if (linesErr) throw new Error(linesErr.message);

    await supabase
      .from("documents")
      .update({ converted_to_invoice_id: newDoc.id })
      .eq("id", quoteId);

    return newDoc.id as string;
  },
}));
