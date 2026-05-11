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

export interface ContactSnapshot {
  name: string;
  taxId: string;
  entityType: "individual" | "company";
  street: string;
  city: string;
  province: string;
  postalCode: string;
  email: string;
  phone: string;
}

export interface DocumentFormInput {
  type: DocumentType;
  number: string;
  contactId: string;
  contactSnapshot: ContactSnapshot;
  issueDate: string;
  lines: LineFormItem[];
  discountPercent: number;
  discountAmount: number;
  subtotal: number;
  taxAmount: number;
  total: number;
  notes: string;
  iban: string;
  originQuoteId?: string;
}

export interface RawDocument {
  id: string;
  type: DocumentType;
  number: string;
  contact_id: string;
  contact_name?: string;
  contact_tax_id?: string;
  contact_entity_type?: string;
  contact_street?: string;
  contact_city?: string;
  contact_province?: string;
  contact_postal_code?: string;
  contact_email?: string;
  contact_phone?: string;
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
  getNextInvoiceNumber: () => Promise<string>;
  fetchDocument: (id: string) => Promise<{ doc: RawDocument; lines: RawLine[] } | null>;
  createDocument: (data: DocumentFormInput) => Promise<string>;
  updateDocument: (id: string, data: DocumentFormInput) => Promise<void>;
  fetchDocuments: (
    filters: DocumentListFilters,
    offset: number,
    limit: number
  ) => Promise<{ items: DocumentListItem[]; hasMore: boolean }>;
  updateDocumentStatus: (id: string, status: string) => Promise<void>;
  convertQuoteToInvoice: (quoteId: string, invoiceNumber: string) => Promise<string>;
  deleteDocument: (id: string) => Promise<void>;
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
        contact_name: data.contactSnapshot.name,
        contact_tax_id: data.contactSnapshot.taxId,
        contact_entity_type: data.contactSnapshot.entityType,
        contact_street: data.contactSnapshot.street,
        contact_city: data.contactSnapshot.city,
        contact_province: data.contactSnapshot.province,
        contact_postal_code: data.contactSnapshot.postalCode,
        contact_email: data.contactSnapshot.email,
        contact_phone: data.contactSnapshot.phone,
        issue_date: data.issueDate,
        discount: data.discountPercent,
        subtotal: data.subtotal,
        tax_amount: data.taxAmount,
        total: data.total,
        notes: data.notes,
        iban: data.iban,
        status: "draft",
        origin_quote_id: data.originQuoteId ?? null,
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
        contact_name: data.contactSnapshot.name,
        contact_tax_id: data.contactSnapshot.taxId,
        contact_entity_type: data.contactSnapshot.entityType,
        contact_street: data.contactSnapshot.street,
        contact_city: data.contactSnapshot.city,
        contact_province: data.contactSnapshot.province,
        contact_postal_code: data.contactSnapshot.postalCode,
        contact_email: data.contactSnapshot.email,
        contact_phone: data.contactSnapshot.phone,
        issue_date: data.issueDate,
        discount: data.discountPercent,
        subtotal: data.subtotal,
        tax_amount: data.taxAmount,
        total: data.total,
        notes: data.notes,
        iban: data.iban,
        origin_quote_id: data.originQuoteId ?? null,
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

  getNextInvoiceNumber: async () => {
    const store = useDocumentStore.getState();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw new Error("Not authenticated");
    const prefix =
      (user.user_metadata?.company_invoice_prefix as string | undefined) ?? "F";
    return store.generateNumber("invoice", prefix);
  },

  convertQuoteToInvoice: async (quoteId, invoiceNumber) => {
    const store = useDocumentStore.getState();

    const result = await store.fetchDocument(quoteId);
    if (!result) throw new Error("Quote not found");
    const { doc, lines } = result;

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw new Error("Not authenticated");

    const { data: newDoc, error: docErr } = await supabase
      .from("documents")
      .insert({
        type: "invoice",
        number: invoiceNumber,
        contact_id: doc.contact_id,
        contact_name: doc.contact_name,
        contact_tax_id: doc.contact_tax_id,
        contact_entity_type: doc.contact_entity_type,
        contact_street: doc.contact_street,
        contact_city: doc.contact_city,
        contact_province: doc.contact_province,
        contact_postal_code: doc.contact_postal_code,
        contact_email: doc.contact_email,
        contact_phone: doc.contact_phone,
        issue_date: new Date().toISOString().split("T")[0],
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
      .update({ converted_to_invoice_id: newDoc.id, status: "converted" })
      .eq("id", quoteId);

    return newDoc.id as string;
  },

  deleteDocument: async (id) => {
    const { error } = await supabase.from("documents").delete().eq("id", id);
    if (error) throw new Error(error.message);
  },
}));
