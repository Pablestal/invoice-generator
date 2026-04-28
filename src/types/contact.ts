export interface Contact {
  id: string;
  userId: string;
  name: string;
  street: string;
  city: string;
  province: string;
  postalCode: string;
  email: string;
  phone: string;
  entityType: "individual" | "company";
  taxId: string;
  createdAt: string;
  updatedAt: string;
}

export type ContactFormData = {
  name: string;
  street: string;
  city: string;
  province: string;
  postalCode: string;
  email: string;
  phone: string;
  entityType: "individual" | "company";
  taxId: string;
};
