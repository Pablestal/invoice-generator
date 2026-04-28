# Invoice Generator

A modern invoicing web app built with React + TypeScript + Vite. Manage quotes and invoices, contacts — with PDF export.

## Tech Stack

- **React + TypeScript + Vite** — frontend framework
- **Tailwind CSS + shadcn/ui** — styling and UI components
- **Zustand** — global state management
- **Supabase** — authentication, database, and storage
- **@react-pdf/renderer** — client-side PDF generation
- **React Hook Form + Zod** — form handling and validation
- **i18next** — internationalization (ES / EN)
- **Capacitor** — future mobile export

## Getting Started

### Prerequisites

- Node.js 18+
- A [Supabase](https://supabase.com) project (EU region recommended)

### Install

```bash
npm install
```

### Environment Variables

Copy `.env.example` to `.env` and fill in your values:

```env
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
VITE_GEMINI_API_KEY=
```

### Run

```bash
npm run dev
```

## Features

- **Dashboard** — overview of recent activity
- **Documents** — create and manage quotes and invoices
  - Auto-generated document numbers from configurable prefix (e.g. `F-2026-0001`)
  - Convert quotes to invoices with full traceability
  - Status workflow: `draft → sent → accepted/rejected` (quotes), `draft → sent → paid/cancelled` (invoices)
  - Non-draft documents are immutable (cancel instead of edit/delete)
  - PDF export per document
- **Contacts** — manage clients (individuals and companies)
- **Settings** — company profile, tax rate, IBAN, document prefixes, logo

## Data Models

### Company

Stored in Supabase `auth.user_metadata` — no separate table.

### Contact (`contacts` table)

Fields: `id`, `name`, `street`, `city`, `province`, `postal_code`, `email`, `phone`, `entity_type` (`individual` | `company`), `tax_id`, `user_id`.

### Document (`documents` table)

Fields: `id`, `type` (`quote` | `invoice`), `number`, `contact_id`, `issue_date`, `issued_at` (immutable), `subtotal`, `tax_amount`, `total`, `notes`, `iban`, `status`, `origin_quote_id`, `converted_to_invoice_id`, `user_id`.

### Document Lines (`document_lines` table)

Fields: `id`, `document_id`, `position`, `quantity`, `concept`, `unit_price`, `discount`, `total`.
