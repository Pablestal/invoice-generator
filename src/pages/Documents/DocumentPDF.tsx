import { Document, Page, View, Text, Image, StyleSheet } from "@react-pdf/renderer";
import type { RawDocument, RawLine } from "@/store/documentStore";

interface CompanyData {
  company_name?: string;
  company_nif?: string;
  company_street?: string;
  company_city?: string;
  company_province?: string;
  company_postal_code?: string;
  company_phone?: string;
  company_email?: string;
  company_logo?: string;
  company_iban?: string;
  company_default_notes?: string;
  company_pdf_color?: string;
  company_pdf_language?: string;
}

interface Props {
  doc: RawDocument;
  lines: RawLine[];
  company: CompanyData;
}

type Lang = "es" | "en";

const LABELS: Record<Lang, {
  invoice: string;
  quote: string;
  date: string;
  billTo: string;
  qty: string;
  description: string;
  unitPrice: string;
  total: string;
  subtotal: string;
  discount: string;
  taxBase: string;
  tax: string;
  totalDue: string;
  notes: string;
  iban: string;
}> = {
  es: {
    invoice: "FACTURA",
    quote: "PRESUPUESTO",
    date: "FECHA",
    billTo: "Datos del cliente",
    qty: "CANTIDAD",
    description: "DESCRIPCIÓN",
    unitPrice: "PRECIO UNITARIO",
    total: "TOTAL",
    subtotal: "Subtotal",
    discount: "Descuento",
    taxBase: "Base imponible",
    tax: "IVA",
    totalDue: "Total a pagar",
    notes: "Notas y condiciones",
    iban: "IBAN",
  },
  en: {
    invoice: "INVOICE",
    quote: "QUOTE",
    date: "DATE",
    billTo: "Bill to",
    qty: "QTY",
    description: "DESCRIPTION",
    unitPrice: "UNIT PRICE",
    total: "TOTAL",
    subtotal: "Subtotal",
    discount: "Discount",
    taxBase: "Taxable base",
    tax: "VAT",
    totalDue: "Total due",
    notes: "Notes and conditions",
    iban: "IBAN",
  },
};

function fmt(n: number): string {
  const abs = Math.abs(n);
  const fixed = abs.toFixed(2);
  const [intPart, decPart] = fixed.split(".");
  const intFormatted = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${n < 0 ? "-" : ""}${intFormatted},${decPart} €`;
}

function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

const DEFAULT_ACCENT = "#7e97ad";

const s = StyleSheet.create({
  page: {
    fontFamily: "Helvetica",
    fontSize: 9,
    color: "#111111",
    paddingTop: 40,
    paddingBottom: 50,
    paddingLeft: 40,
    paddingRight: 40,
  },
  // ── Company header ──────────────────────────────────────────────────────────
  companyHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },
  companyName: {
    fontSize: 11,
    fontFamily: "Helvetica-Bold",
    marginBottom: 5,
  },
  companyLine: {
    fontSize: 9,
    color: "#444444",
    marginBottom: 2,
  },
  logo: {
    width: 160,
    height: 120,
    objectFit: "contain",
  },
  // ── Title bar ───────────────────────────────────────────────────────────────
  titleBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 9,
    paddingHorizontal: 12,
    marginBottom: 20,
  },
  titleBarText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontFamily: "Helvetica-Bold",
  },
  // ── Client section ──────────────────────────────────────────────────────────
  clientSection: {
    marginBottom: 20,
    alignSelf: "flex-start",
  },
  clientSectionLabel: {
    fontSize: 8,
    color: "#888888",
    borderBottomWidth: 0.5,
    borderBottomColor: "#CCCCCC",
    paddingBottom: 3,
    marginBottom: 6,
  },
  clientName: {
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
    marginBottom: 3,
  },
  clientLine: {
    fontSize: 9,
    color: "#444444",
    marginBottom: 2,
  },
  // ── Lines table ─────────────────────────────────────────────────────────────
  tableHeaderRow: {
    flexDirection: "row",
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  tableHeaderCell: {
    color: "#FFFFFF",
    fontSize: 8,
    fontFamily: "Helvetica-Bold",
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 0.5,
    borderBottomColor: "#E8E8E8",
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  tableRowAlt: {
    flexDirection: "row",
    backgroundColor: "#F7F7F7",
    borderBottomWidth: 0.5,
    borderBottomColor: "#E8E8E8",
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  tableCell: {
    fontSize: 9,
    color: "#222222",
  },
  colQty: { width: "10%" },
  colConcept: { width: "52%" },
  colUnitPrice: { width: "22%", textAlign: "right" },
  colTotal: { width: "16%", textAlign: "right" },
  // ── Totals ──────────────────────────────────────────────────────────────────
  totalsWrapper: {
    alignItems: "flex-end",
    marginTop: 12,
    marginBottom: 16,
  },
  totalsBox: {
    width: "42%",
  },
  totalsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 3,
  },
  totalsLabel: {
    fontSize: 9,
    color: "#666666",
  },
  totalsValue: {
    fontSize: 9,
    color: "#222222",
  },
  totalsDiscountValue: {
    fontSize: 9,
    color: "#B91C1C",
  },
  totalsDivider: {
    borderTopWidth: 0.5,
    borderTopColor: "#CCCCCC",
    marginTop: 3,
    paddingTop: 5,
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 3,
  },
  totalLabel: {
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
    color: "#111111",
  },
  totalValue: {
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
    color: "#111111",
  },
  // ── Notes ───────────────────────────────────────────────────────────────────
  notesSection: {
    marginBottom: 16,
  },
  notesLabel: {
    fontSize: 8,
    color: "#888888",
    marginBottom: 4,
  },
  notesText: {
    fontSize: 9,
    color: "#444444",
    lineHeight: 1.5,
  },
  // ── Company default notes ───────────────────────────────────────────────────
  companyNotesSection: {
    marginTop: 16,
    paddingTop: 10,
    borderTopWidth: 0.5,
    borderTopColor: "#DDDDDD",
  },
  companyNotesText: {
    fontSize: 8,
    color: "#888888",
    lineHeight: 1.5,
  },
  // ── IBAN bar ─────────────────────────────────────────────────────────────────
  ibanBar: {
    paddingVertical: 9,
    paddingHorizontal: 12,
    marginTop: 8,
    alignSelf: "flex-start",
  },
  ibanText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
  },
});

export default function DocumentPDF({ doc, lines, company }: Props) {
  const accent = company.company_pdf_color || DEFAULT_ACCENT;
  const accentStyle = { backgroundColor: accent };

  const lang = (company.company_pdf_language ?? "es") as Lang;
  const l = LABELS[lang] ?? LABELS.es;

  const lineSubtotal = lines.reduce((sum, ln) => sum + ln.total, 0);
  const hasDiscount = doc.discount > 0;
  const discountAmount = hasDiscount
    ? Math.round((lineSubtotal * doc.discount) / 100 * 100) / 100
    : 0;
  const taxRate = doc.subtotal > 0 ? Math.round((doc.tax_amount / doc.subtotal) * 100) : 0;

  const docTypeLabel = doc.type === "invoice" ? l.invoice : l.quote;
  const iban = doc.iban || company.company_iban || "";
  const taxLabel = doc.contact_entity_type === "company" ? "CIF" : "NIF";

  const companyAddressLine = [
    company.company_postal_code,
    company.company_city,
    company.company_province,
  ]
    .filter(Boolean)
    .join(", ");

  const clientAddressLine = [
    doc.contact_postal_code,
    doc.contact_city,
    doc.contact_province,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <Document>
      <Page size="A4" style={s.page}>

        {/* Company header */}
        <View style={s.companyHeader}>
          <View>
            {company.company_name && (
              <Text style={s.companyName}>{company.company_name}</Text>
            )}
            {company.company_street && (
              <Text style={s.companyLine}>{company.company_street}</Text>
            )}
            {companyAddressLine && (
              <Text style={s.companyLine}>{companyAddressLine}</Text>
            )}
            {company.company_phone && (
              <Text style={s.companyLine}>TEL: {company.company_phone}</Text>
            )}
            {company.company_nif && (
              <Text style={s.companyLine}>NIF: {company.company_nif}</Text>
            )}
          </View>
          {company.company_logo && (
            <Image src={company.company_logo} style={s.logo} />
          )}
        </View>

        {/* Title bar */}
        <View style={[s.titleBar, accentStyle]}>
          <Text style={s.titleBarText}>
            {docTypeLabel} [N.º {doc.number}]
          </Text>
          <Text style={s.titleBarText}>
            {l.date} {formatDate(doc.issue_date)}
          </Text>
        </View>

        {/* Client */}
        {doc.contact_name && (
          <View style={s.clientSection}>
            <Text style={s.clientSectionLabel}>{l.billTo}</Text>
            <Text style={s.clientName}>{doc.contact_name}</Text>
            {doc.contact_street && (
              <Text style={s.clientLine}>{doc.contact_street}</Text>
            )}
            {clientAddressLine && (
              <Text style={s.clientLine}>{clientAddressLine}</Text>
            )}
            {doc.contact_tax_id && (
              <Text style={s.clientLine}>{taxLabel}: {doc.contact_tax_id}</Text>
            )}
          </View>
        )}

        {/* Lines table */}
        <View>
          <View style={[s.tableHeaderRow, accentStyle]}>
            <Text style={[s.tableHeaderCell, s.colQty]}>{l.qty}</Text>
            <Text style={[s.tableHeaderCell, s.colConcept]}>{l.description}</Text>
            <Text style={[s.tableHeaderCell, s.colUnitPrice]}>{l.unitPrice}</Text>
            <Text style={[s.tableHeaderCell, s.colTotal]}>{l.total}</Text>
          </View>
          {lines.map((line) => (
            <View key={line.id} style={s.tableRow}>
              <Text style={[s.tableCell, s.colQty]}>{line.quantity}</Text>
              <Text style={[s.tableCell, s.colConcept]}>{line.concept}</Text>
              <Text style={[s.tableCell, s.colUnitPrice]}>{fmt(line.unit_price)}</Text>
              <Text style={[s.tableCell, s.colTotal]}>{fmt(line.total)}</Text>
            </View>
          ))}
          <View style={s.tableRow}>
            <Text style={[s.tableCell, s.colQty]}> </Text>
            <Text style={[s.tableCell, s.colConcept]}> </Text>
            <Text style={[s.tableCell, s.colUnitPrice]}> </Text>
            <Text style={[s.tableCell, s.colTotal]}> </Text>
          </View>
        </View>

        {/* Totals */}
        <View style={s.totalsWrapper}>
          <View style={s.totalsBox}>
            {hasDiscount ? (
              <>
                <View style={s.totalsRow}>
                  <Text style={s.totalsLabel}>{l.subtotal}</Text>
                  <Text style={s.totalsValue}>{fmt(lineSubtotal)}</Text>
                </View>
                <View style={s.totalsRow}>
                  <Text style={s.totalsLabel}>{l.discount} {doc.discount}%</Text>
                  <Text style={s.totalsDiscountValue}>-{fmt(discountAmount)}</Text>
                </View>
                <View style={[s.totalsRow, s.totalsDivider]}>
                  <Text style={s.totalsLabel}>{l.taxBase}</Text>
                  <Text style={s.totalsValue}>{fmt(doc.subtotal)}</Text>
                </View>
              </>
            ) : (
              <View style={s.totalsRow}>
                <Text style={s.totalsLabel}>{l.subtotal}</Text>
                <Text style={s.totalsValue}>{fmt(doc.subtotal)}</Text>
              </View>
            )}
            <View style={s.totalsRow}>
              <Text style={s.totalsLabel}>{l.tax} {taxRate}%</Text>
              <Text style={s.totalsValue}>{fmt(doc.tax_amount)}</Text>
            </View>
            <View style={[s.totalRow, s.totalsDivider]}>
              <Text style={s.totalLabel}>{l.totalDue}</Text>
              <Text style={s.totalValue}>{fmt(doc.total)}</Text>
            </View>
          </View>
        </View>

        {/* Notes */}
        {doc.notes?.trim() && (
          <View style={s.notesSection}>
            <Text style={s.notesLabel}>{l.notes}</Text>
            <Text style={s.notesText}>{doc.notes}</Text>
          </View>
        )}

        {/* IBAN bar */}
        {iban && (
          <View style={[s.ibanBar, accentStyle]}>
            <Text style={s.ibanText}>{l.iban}:  {iban}</Text>
          </View>
        )}

        {/* Company default notes */}
        {company.company_default_notes?.trim() && (
          <View style={s.companyNotesSection}>
            <Text style={s.companyNotesText}>{company.company_default_notes}</Text>
          </View>
        )}

      </Page>
    </Document>
  );
}
