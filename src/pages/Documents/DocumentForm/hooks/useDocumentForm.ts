import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";
import { useDocumentStore, type LineFormItem } from "@/store/documentStore";
import type { DocumentType } from "@/types/document";
import type { Contact, ContactFormData } from "@/types/contact";
import { today, newLine, fmt as _fmt } from "../utils";

// fmt is only used for error messages via t(), not directly in the hook
void _fmt;

export function useDocumentForm(editId?: string) {
  const navigate = useNavigate();
  const { t } = useTranslation("documents");
  const { t: tContacts } = useTranslation("contacts");
  const isNew = !editId;

  const { generateNumber, fetchDocument, createDocument, updateDocument } =
    useDocumentStore();

  // ── Form state ──────────────────────────────────────────────────────────────

  const [docType, setDocType] = useState<DocumentType>("invoice");
  const [number, setNumber] = useState("");
  const [issueDate, setIssueDate] = useState(today());
  const [contact, setContact] = useState<Contact | null>(null);
  const [lines, setLines] = useState<LineFormItem[]>([newLine()]);
  const [discountPercent, setDiscountPercent] = useState(0);
  const [notes, setNotes] = useState("");
  const [iban, setIban] = useState("");

  // ── Company metadata ────────────────────────────────────────────────────────

  const [taxRate, setTaxRate] = useState(21);
  const [invoicePrefix, setInvoicePrefix] = useState("F");
  const [quotePrefix, setQuotePrefix] = useState("CVN");

  // ── Derived totals ──────────────────────────────────────────────────────────

  const lineSubtotal = lines.reduce((s, l) => s + l.total, 0);
  const discountAmount =
    Math.round(lineSubtotal * (discountPercent / 100) * 100) / 100;
  const subtotal = Math.round((lineSubtotal - discountAmount) * 100) / 100;
  const taxAmount = Math.round(subtotal * (taxRate / 100) * 100) / 100;
  const total = Math.round((subtotal + taxAmount) * 100) / 100;

  // ── UI state ────────────────────────────────────────────────────────────────

  const [loading, setLoading] = useState(!isNew);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // ── Client search ───────────────────────────────────────────────────────────

  const [clientSearch, setClientSearch] = useState("");
  const [clientResults, setClientResults] = useState<Contact[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const searchDebounce = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Dialog state ────────────────────────────────────────────────────────────

  const [showNewClientDialog, setShowNewClientDialog] = useState(false);
  const [showEditClientDialog, setShowEditClientDialog] = useState(false);

  // ── Refs ────────────────────────────────────────────────────────────────────

  const numberAutoRef = useRef(true);
  const metaLoadedRef = useRef(false);

  // ── Load company metadata + initial number generation ───────────────────────

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return;
      const m = user.user_metadata ?? {};
      const rate = parseFloat(m.company_tax_rate ?? "21");
      setTaxRate(isNaN(rate) ? 21 : rate);

      const invPrefix = m.company_invoice_prefix || "F";
      const quoPrefix = m.company_quote_prefix || "CVN";
      setInvoicePrefix(invPrefix);
      setQuotePrefix(quoPrefix);
      setNotes(m.company_default_notes ?? "");
      setIban(m.company_iban ?? "");

      metaLoadedRef.current = true;

      if (isNew && numberAutoRef.current) {
        const activePrefix = docType === "invoice" ? invPrefix : quoPrefix;
        const n = await generateNumber(docType, activePrefix);
        setNumber(n);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Re-generate number when doc type changes (after meta is loaded) ─────────

  const prefix = docType === "invoice" ? invoicePrefix : quotePrefix;

  const genNumber = useCallback(async () => {
    const n = await generateNumber(docType, prefix);
    setNumber(n);
  }, [docType, prefix, generateNumber]);

  useEffect(() => {
    if (!isNew || !numberAutoRef.current || !metaLoadedRef.current) return;
    genNumber();
  }, [isNew, genNumber]);

  // ── Load existing document for edit ─────────────────────────────────────────

  useEffect(() => {
    if (!editId) return;

    fetchDocument(editId).then((result) => {
      if (!result) {
        setLoadError(t("errors.notFound"));
        setLoading(false);
        return;
      }

      const { doc, lines: rawLines } = result;

      if (doc.status !== "draft") {
        setLoadError(t("errors.notDraft"));
        setLoading(false);
        return;
      }

      setDocType(doc.type);
      setNumber(doc.number);
      setIssueDate(doc.issue_date);
      setDiscountPercent(doc.discount ?? 0);
      setNotes(doc.notes ?? "");
      setIban(doc.iban ?? "");
      numberAutoRef.current = false;

      setLines(
        rawLines.map((l) => ({
          _id: crypto.randomUUID(),
          quantity: l.quantity,
          concept: l.concept,
          unitPrice: l.unit_price,
          total: l.total,
        })),
      );

      supabase
        .from("contacts")
        .select("*")
        .eq("id", doc.contact_id)
        .single()
        .then(({ data }) => {
          if (data) {
            setContact({
              id: data.id,
              userId: data.user_id,
              name: data.name ?? "",
              entityType: data.entity_type ?? "individual",
              taxId: data.tax_id ?? "",
              street: data.street ?? "",
              city: data.city ?? "",
              province: data.province ?? "",
              postalCode: data.postal_code ?? "",
              email: data.email ?? "",
              phone: data.phone ?? "",
              createdAt: data.created_at ?? "",
              updatedAt: data.updated_at ?? "",
            });
          }
          setLoading(false);
        });
    });
  }, [editId, fetchDocument, t]);

  // ── Close search dropdown on outside click ───────────────────────────────────

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  // ── Handlers ────────────────────────────────────────────────────────────────

  function handleDocTypeChange(type: DocumentType) {
    setDocType(type);
    // genNumber effect fires automatically when docType changes and numberAutoRef.current is true
  }

  function handleNumberChange(value: string) {
    setNumber(value);
    numberAutoRef.current = false;
    if (errors.number) {
      setErrors((prev) => {
        const n = { ...prev };
        delete n.number;
        return n;
      });
    }
  }

  function handleIssueDateChange(value: string) {
    setIssueDate(value);
    if (errors.issueDate) {
      setErrors((prev) => {
        const n = { ...prev };
        delete n.issueDate;
        return n;
      });
    }
  }

  function handleSearchChange(value: string) {
    setClientSearch(value);
    setShowDropdown(true);
    if (searchDebounce.current) clearTimeout(searchDebounce.current);

    if (!value.trim()) {
      setClientResults([]);
      setSearchLoading(false);
      setShowDropdown(false);
      return;
    }

    setSearchLoading(true);
    searchDebounce.current = setTimeout(async () => {
      const q = value.trim();
      const { data } = await supabase
        .from("contacts")
        .select("*")
        .or(`name.ilike.%${q}%,tax_id.ilike.%${q}%`)
        .order("name")
        .limit(8);

      setClientResults(
        (data ?? []).map((r) => ({
          id: r.id,
          userId: r.user_id,
          name: r.name ?? "",
          entityType: r.entity_type ?? "individual",
          taxId: r.tax_id ?? "",
          street: r.street ?? "",
          city: r.city ?? "",
          province: r.province ?? "",
          postalCode: r.postal_code ?? "",
          email: r.email ?? "",
          phone: r.phone ?? "",
          createdAt: r.created_at ?? "",
          updatedAt: r.updated_at ?? "",
        })),
      );
      setSearchLoading(false);
    }, 250);
  }

  function selectContact(c: Contact) {
    setContact(c);
    setClientSearch("");
    setClientResults([]);
    setShowDropdown(false);
    if (errors.contact) setErrors((e) => ({ ...e, contact: "" }));
  }

  function clearContact() {
    setContact(null);
  }

  async function handleNewClientSave(
    form: ContactFormData,
    saveToAgenda: boolean,
  ) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const row = {
      name: form.name,
      street: form.street,
      city: form.city,
      province: form.province,
      postal_code: form.postalCode,
      email: form.email,
      phone: form.phone,
      entity_type: form.entityType,
      tax_id: form.taxId,
      user_id: user.id,
    };

    const { data, error } = await supabase
      .from("contacts")
      .insert(row)
      .select()
      .single();

    if (error || !data) return;

    const newContact: Contact = {
      id: data.id,
      userId: data.user_id,
      name: data.name ?? "",
      entityType: data.entity_type ?? "individual",
      taxId: data.tax_id ?? "",
      street: data.street ?? "",
      city: data.city ?? "",
      province: data.province ?? "",
      postalCode: data.postal_code ?? "",
      email: data.email ?? "",
      phone: data.phone ?? "",
      createdAt: data.created_at ?? "",
      updatedAt: data.updated_at ?? "",
    };

    // saveToAgenda=false: contact is still persisted for FK, just not surfaced in store
    void saveToAgenda;

    selectContact(newContact);
    setShowNewClientDialog(false);
  }

  async function handleEditClientSave(
    form: ContactFormData,
    saveToAgenda: boolean,
  ) {
    if (!contact) return;

    const updated: Contact = {
      ...contact,
      name: form.name,
      entityType: form.entityType,
      taxId: form.taxId,
      street: form.street,
      city: form.city,
      province: form.province,
      postalCode: form.postalCode,
      email: form.email,
      phone: form.phone,
    };

    if (saveToAgenda) {
      await supabase
        .from("contacts")
        .update({
          name: form.name,
          street: form.street,
          city: form.city,
          province: form.province,
          postal_code: form.postalCode,
          email: form.email,
          phone: form.phone,
          entity_type: form.entityType,
          tax_id: form.taxId,
        })
        .eq("id", contact.id);
    }

    setContact(updated);
    setShowEditClientDialog(false);
  }

  function updateLine(idx: number, updated: LineFormItem) {
    setLines((ls) => ls.map((l, i) => (i === idx ? updated : l)));
    const keys = [`line_${idx}_concept`, `line_${idx}_quantity`];
    if (keys.some((k) => errors[k])) {
      setErrors((e) => {
        const next = { ...e };
        keys.forEach((k) => delete next[k]);
        return next;
      });
    }
  }

  function deleteLine(idx: number) {
    setLines((ls) => ls.filter((_, i) => i !== idx));
  }

  function addLine() {
    setLines((ls) => (ls.length < 100 ? [...ls, newLine()] : ls));
  }

  function handleDiscountChange(v: number) {
    setDiscountPercent(v);
  }

  function handleNotesChange(v: string) {
    setNotes(v);
  }

  // ── Validation ───────────────────────────────────────────────────────────────

  async function validateAndCheck(): Promise<boolean> {
    const errs: Record<string, string> = {};

    if (!number.trim()) {
      errs.number = t("validation.numberRequired");
    }

    if (!issueDate) {
      errs.issueDate = t("validation.issueDateRequired");
    }

    if (!contact) {
      errs.contact = t("validation.clientRequired");
    }

    const filledLines = lines.filter(
      (l) => l.concept.trim() || l.quantity > 0 || l.unitPrice > 0,
    );
    if (filledLines.length === 0) {
      errs.lines = t("validation.linesRequired");
    }

    lines.forEach((l, i) => {
      const hasContent = l.concept.trim() || l.quantity > 0 || l.unitPrice > 0;
      if (!hasContent) return;

      if (!l.concept.trim()) {
        errs[`line_${i}_concept`] = t("validation.conceptRequired");
      } else if (l.concept.length > 150) {
        errs[`line_${i}_concept`] = t("validation.conceptMaxLength");
      }

      if (l.unitPrice < 0) {
        errs[`line_${i}_unitPrice`] = t("validation.priceNegative");
      }
    });

    if (discountPercent < 0 || discountPercent > 100) {
      errs.discount = t("validation.discountRange");
    }

    setErrors(errs);
    if (Object.keys(errs).length > 0) return false;

    if (number.trim()) {
      let query = supabase
        .from("documents")
        .select("id")
        .eq("number", number.trim());
      if (editId) query = query.neq("id", editId);
      const { data } = await query.maybeSingle();
      if (data) {
        setErrors((prev) => ({
          ...prev,
          number: t("validation.numberExists"),
        }));
        return false;
      }
    }

    return true;
  }

  // ── Save ─────────────────────────────────────────────────────────────────────

  async function handleSave() {
    const ok = await validateAndCheck();
    if (!ok || !contact) return;

    setSaving(true);
    setSaveError(null);

    const validLines = lines.filter(
      (l) => l.concept.trim() || l.quantity > 0 || l.unitPrice > 0,
    );

    try {
      const payload = {
        type: docType,
        number: number.trim(),
        contactId: contact.id,
        issueDate,
        lines: validLines,
        discountPercent,
        discountAmount,
        subtotal,
        taxAmount,
        total,
        notes,
        iban,
      };

      let docId: string;
      if (isNew) {
        docId = await createDocument(payload);
      } else {
        await updateDocument(editId!, payload);
        docId = editId!;
      }

      setSaved(true);
      setTimeout(() => navigate(`/documents/${docId}`), 700);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "";

      if (/unique.*number|number.*unique/i.test(msg)) {
        setErrors((prev) => ({
          ...prev,
          number: t("validation.numberExists"),
        }));
      } else if (/concept.*length|check.*concept/i.test(msg)) {
        setSaveError(t("errors.saveFailed"));
      } else {
        setSaveError(msg || t("errors.saveFailed"));
      }

      setSaving(false);
    }
  }

  return {
    // form values
    docType,
    number,
    issueDate,
    contact,
    lines,
    discountPercent,
    notes,
    iban,
    // company / derived
    taxRate,
    lineSubtotal,
    discountAmount,
    subtotal,
    taxAmount,
    total,
    // ui state
    loading,
    loadError,
    saving,
    saved,
    saveError,
    errors,
    isNew,
    // search state
    clientSearch,
    clientResults,
    showDropdown,
    searchLoading,
    searchRef,
    // dialog state
    showNewClientDialog,
    setShowNewClientDialog,
    showEditClientDialog,
    setShowEditClientDialog,
    // handlers
    handleDocTypeChange,
    handleNumberChange,
    handleIssueDateChange,
    handleSearchChange,
    selectContact,
    clearContact,
    handleNewClientSave,
    handleEditClientSave,
    updateLine,
    deleteLine,
    addLine,
    handleDiscountChange,
    handleNotesChange,
    handleSave,
    // translations forwarded to children
    t,
    tContacts,
  };
}
