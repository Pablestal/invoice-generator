import type { ContactFormData } from "@/types/contact";
import type { LineFormItem } from "@/store/documentStore";

export const inputClass =
  "w-full border border-accent rounded-lg px-3 py-2 text-sm bg-background text-text-primary placeholder:text-text-secondary/40 focus:outline-none focus:ring-1 focus:ring-text-primary/20 transition-shadow";

export const EMPTY_CLIENT: ContactFormData = {
  name: "",
  entityType: "individual",
  taxId: "",
  street: "",
  city: "",
  province: "",
  postalCode: "",
  email: "",
  phone: "",
};

export function today() {
  return new Date().toISOString().split("T")[0];
}

export function newLine(): LineFormItem {
  return {
    _id: crypto.randomUUID(),
    quantity: 0,
    concept: "",
    unitPrice: 0,
    total: 0,
  };
}

export function calcLineTotal(q: number, p: number) {
  return Math.round((q || 1) * p * 100) / 100;
}

export function fmt(n: number) {
  return n.toLocaleString("es-ES", { style: "currency", currency: "EUR" });
}

export function fmtPrice(n: number) {
  return (
    n.toLocaleString("es-ES", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }) + " €"
  );
}

export function parsePrice(raw: string): number {
  // Accept both comma and dot as decimal separator; strip currency symbols
  const normalized = raw.trim().replace(/[€\s]/g, "").replace(",", ".");
  const parsed = parseFloat(normalized);
  return isNaN(parsed) || parsed < 0 ? 0 : Math.round(parsed * 100) / 100;
}

export function validateClientForm(
  form: ContactFormData,
): Partial<Record<keyof ContactFormData, string>> {
  const errs: Partial<Record<keyof ContactFormData, string>> = {};
  if (!form.name.trim()) errs.name = "Nombre obligatorio";
  return errs;
}
