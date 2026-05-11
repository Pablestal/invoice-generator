import { useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { Contact } from "@/types/contact";

export interface GeminiExtractedContact {
  name: string | null;
  taxId: string | null;
  street: string | null;
  city: string | null;
  province: string | null;
  postalCode: string | null;
  email: string | null;
  phone: string | null;
}

export interface GeminiExtractedLine {
  concept: string;
  quantity: number;
  unitPrice: number;
  discount: number;
}

export interface GeminiExtracted {
  contact: GeminiExtractedContact;
  lines: GeminiExtractedLine[];
  notes: string | null;
  issueDate: string | null;
}

const GEMINI_MODEL = "gemini-2.5-pro";
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

async function toBase64(file: File, maxBytes = 4 * 1024 * 1024): Promise<string> {
  return new Promise((resolve) => {
    if (file.size <= maxBytes) {
      const reader = new FileReader();
      reader.onload = () => resolve((reader.result as string).split(",")[1]);
      reader.readAsDataURL(file);
      return;
    }
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.sqrt(maxBytes / file.size) * 0.9;
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/jpeg", 0.8).split(",")[1]);
    };
    img.src = url;
  });
}

export function useGeminiExtract(
  onFill: (extracted: GeminiExtracted, contacts: Contact[]) => { message: string; type: "info" | "error" },
) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [extracting, setExtracting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [messageType, setMessageType] = useState<"info" | "error">("info");

  function triggerFilePicker() {
    fileInputRef.current?.click();
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
    setMessage(null);
    e.target.value = "";
  }

  function clearImage() {
    setImageFile(null);
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImagePreview(null);
    setMessage(null);
  }

  async function handleExtract() {
    if (!imageFile) return;
    setExtracting(true);
    setMessage(null);

    try {
      const [{ data: userData }, { data: contactsData }] = await Promise.all([
        supabase.auth.getUser(),
        supabase.from("contacts").select(
          "id, name, tax_id, street, city, province, postal_code, email, phone, entity_type, user_id, created_at, updated_at",
        ),
      ]);

      const company = userData.user?.user_metadata ?? {};
      const contacts: Contact[] = (contactsData ?? []).map((r) => ({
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
      }));

      const base64 = await toBase64(imageFile);

      const prompt = `You are helping extract invoice data for the following company:
- Company name: ${company.company_name ?? ""}
- City: ${company.company_city ?? ""}
- Business activity: ${company.company_activity ?? ""}

Use the business activity to interpret handwritten or ambiguous line items and correct spelling mistakes in concepts based on this context.

Known clients (use to match partial or misspelled names in the image):
${contacts.map((c) => c.name).join("\n")}

Extract invoice or quote data from this image and return ONLY a valid JSON object with no explanation, no markdown, no backticks:
{
  "contact": {
    "name": "",
    "taxId": "",
    "street": "",
    "city": "",
    "province": "",
    "postalCode": "",
    "email": "",
    "phone": ""
  },
  "lines": [
    {
      "concept": "",
      "quantity": 1,
      "unitPrice": 0,
      "discount": 0
    }
  ],
  "notes": "",
  "issueDate": ""
}
For issueDate: if the image contains an issue date, emission date, or document date, return it in YYYY-MM-DD format. If not found, use null.
If any other field is not found in the image, use null.`;

      const res = await fetch(
        `${GEMINI_URL}?key=${import.meta.env.VITE_GEMINI_API_KEY}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { text: prompt },
                  { inline_data: { mime_type: imageFile.type, data: base64 } },
                ],
              },
            ],
          }),
        },
      );

      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const json = await res.json();
      const text: string | undefined = json.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) throw new Error("empty response");

      // Strip potential markdown fences just in case
      const cleaned = text.replace(/```(?:json)?/gi, "").trim();
      const extracted: GeminiExtracted = JSON.parse(cleaned);

      const result = onFill(extracted, contacts);
      setMessage(result.message);
      setMessageType(result.type);
    } catch {
      setMessage("No se pudieron extraer los datos de la imagen");
      setMessageType("error");
    } finally {
      setExtracting(false);
    }
  }

  return {
    fileInputRef,
    imageFile,
    imagePreview,
    extracting,
    message,
    messageType,
    triggerFilePicker,
    handleFileChange,
    clearImage,
    handleExtract,
  };
}
