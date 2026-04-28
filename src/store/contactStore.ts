import { create } from "zustand";
import type { Contact, ContactFormData } from "../types/contact";
import { supabase } from "@/lib/supabase";

function fromRow(row: Record<string, unknown>): Contact {
  return {
    id: row.id as string,
    userId: row.user_id as string,
    name: row.name as string,
    street: (row.street as string) ?? "",
    city: (row.city as string) ?? "",
    province: (row.province as string) ?? "",
    postalCode: (row.postal_code as string) ?? "",
    email: (row.email as string) ?? "",
    phone: (row.phone as string) ?? "",
    entityType: row.entity_type as "individual" | "company",
    taxId: (row.tax_id as string) ?? "",
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

function toRow(data: ContactFormData) {
  return {
    name: data.name,
    street: data.street,
    city: data.city,
    province: data.province,
    postal_code: data.postalCode,
    email: data.email,
    phone: data.phone,
    entity_type: data.entityType,
    tax_id: data.taxId,
  };
}

interface ContactState {
  contacts: Contact[];
  loading: boolean;
  error: string | null;
  fetchContacts: () => Promise<void>;
  createContact: (data: ContactFormData) => Promise<Contact>;
  updateContact: (id: string, data: ContactFormData) => Promise<void>;
  deleteContact: (id: string) => Promise<void>;
}

export const useContactStore = create<ContactState>((set) => ({
  contacts: [],
  loading: false,
  error: null,

  fetchContacts: async () => {
    set({ loading: true, error: null, contacts: [] });
    const { data, error } = await supabase
      .from("contacts")
      .select("*")
      .order("name");
    if (error) {
      set({ loading: false, error: error.message });
      return;
    }
    set({ contacts: (data ?? []).map(fromRow), loading: false });
  },

  createContact: async (formData) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("No autenticado.");
    const { data, error } = await supabase
      .from("contacts")
      .insert({ ...toRow(formData), user_id: user.id })
      .select()
      .single();
    if (error) throw new Error(error.message);
    const contact = fromRow(data);
    set((state) => ({
      contacts: [...state.contacts, contact].sort((a, b) =>
        a.name.localeCompare(b.name),
      ),
    }));
    return contact;
  },

  updateContact: async (id, formData) => {
    const { data, error } = await supabase
      .from("contacts")
      .update(toRow(formData))
      .eq("id", id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    const updated = fromRow(data);
    set((state) => ({
      contacts: state.contacts
        .map((c) => (c.id === id ? updated : c))
        .sort((a, b) => a.name.localeCompare(b.name)),
    }));
  },

  deleteContact: async (id) => {
    const { error } = await supabase.from("contacts").delete().eq("id", id);
    if (error) throw new Error(error.message);
    set((state) => ({
      contacts: state.contacts.filter((c) => c.id !== id),
    }));
  },
}));
