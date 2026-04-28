# Project: Invoicing App

## Tech Stack

- React + TypeScript + Vite
- Tailwind CSS + shadcn/ui
- Zustand (state management)
- Supabase (auth, database, storage)
- @react-pdf/renderer (PDF generation)
- Capacitor (future mobile export)

## Project Structure

src/
assets/
components/
ui/ # shadcn components
layout/ # AppShell, BottomNav, Sidebar, Header
pages/
Login/
Dashboard/
Documents/
Contacts/
Settings/
store/ # Zustand stores
lib/
supabase.ts # Supabase client
types/ # TypeScript interfaces
hooks/ # Custom hooks
utils/

## Environment Variables

VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
VITE_GEMINI_API_KEY=

## Color Palette

- background: #F0F2F2
- surface: #FFFFFF
- text-primary: #00010D
- text-secondary: #0D0D0D (reduced opacity)
- accent: #BFC5D9

## Typography

- Headings: Space Grotesk
- Body / UI: Inter

## Navigation

- Desktop: sidebar (icon + label, active item highlighted)
- Mobile/tablet: bottom nav bar + central FAB (+)
- 4 sections: Dashboard, Documents, Contacts, Settings

## Data Models

### Company

Stored in Supabase auth user_metadata:

- company_name, company_street, company_city, company_province
- company_postal_code, company_phone, company_email, company_nif
- company_iban, company_tax_rate, company_quote_prefix
- company_invoice_prefix, company_default_notes, company_logo (base64)

### Contact (table: contacts)

- id, name, street, city, province, postal_code
- email, phone
- entity_type: 'individual' | 'company'
- tax_id, user_id, created_at, updated_at

### Document (table: documents)

- id, type: 'quote' | 'invoice', number
- contact_id, issue_date, issued_at (immutable timestamp)
- subtotal, tax_amount, total
- notes, iban
- status:
  - quotes: 'draft' | 'sent' | 'accepted' | 'rejected'
  - invoices: 'draft' | 'sent' | 'paid' | 'cancelled'
- origin_quote_id, converted_to_invoice_id
- hash, previous_hash, verifactu_status (future Verifactu)
- user_id, created_at, updated_at

### Document Lines (table: document_lines)

- id, document_id, position
- quantity, concept, unit_price, discount, total
- created_at

## Business Rules

- Documents with status other than 'draft' cannot be edited or deleted, only cancelled
- issued_at is set automatically when status changes from draft and is immutable
- Line total = quantity × unit_price × (1 - discount / 100)
- Document subtotal = sum of line totals
- Document tax_amount = subtotal × (tax_rate / 100)
- Document total = subtotal + tax_amount
- Converting a quote to invoice: copies all data, assigns next invoice number, links both via origin_quote_id and converted_to_invoice_id
- Document numbers are auto-generated from prefix + sequential zero-padded number (e.g. F-2026-0001)

## Supabase

- Region: EU (Frankfurt)
- RLS enabled on all tables — each user only accesses their own data
- Company data stored in auth user_metadata, not a separate table
- issued_at and hash fields are set via database triggers

## Verifactu (future)

- Fields prepared: hash, previous_hash, verifactu_status, issued_at
- Each invoice will need a chained hash with the previous one
- Issued documents are immutable by design (enforced via DB trigger)

## Image to Invoice (future)

- Button "Fill from image" in the Create Document form
- Uses Google Gemini API (gemini-1.5-flash, free tier)
- API key: VITE_GEMINI_API_KEY
- Returns structured JSON to pre-fill the form

## Key Libraries Usage

- Supabase auth: email + password, no public registration
- Company data: supabase.auth.getUser() → user.user_metadata
- PDF: @react-pdf/renderer, generated client-side
- State: Zustand stores for auth, documents, contacts
- Forms: React Hook Form + Zod for validation

## i18n

- Never hardcode user-visible text in components — always use `useTranslation` and the corresponding JSON locale files
- Each page has its own namespace (e.g. `contacts`, `documents`, `settings`)
- Locale files are at `src/i18n/locales/{es,en}/{namespace}.json`
- Always add keys to both `es` and `en` files at the same time

## Style Guidelines

- Light mode only
- Minimalist and modern
- Generous whitespace, subtle borders, no heavy shadows
- No gradients, no illustrations — flat and refined
- Thin stroke icons
- All buttons, links and interactive elements must have `cursor-pointer` — enforced globally in `index.css` via `button:not(:disabled), a, [role="button"]`; never omit it from custom clickable elements (e.g. `<div onClick>`, `<tr onClick>`)
- Color-coded status badges:
  - draft: grey
  - sent: blue
  - accepted/paid: green
  - rejected/cancelled: red
