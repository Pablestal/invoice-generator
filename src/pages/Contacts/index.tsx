import { useEffect, useState } from "react";
import { usePersistedTab } from "@/hooks/usePersistedTab";
import { useNavigate } from "react-router-dom";
import { Search, UserPlus, Users } from "lucide-react";
import { useContactStore } from "@/store/contactStore";
import type { Contact } from "@/types/contact";

type Tab = "all" | "company" | "individual";

const TABS: { key: Tab; label: string }[] = [
  { key: "all", label: "Todos" },
  { key: "company", label: "Empresas" },
  { key: "individual", label: "Autónomos" },
];

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

function EntityBadge({ type }: { type: Contact["entityType"] }) {
  const isCompany = type === "company";
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold tracking-wide uppercase shrink-0 ${
        isCompany
          ? "bg-accent/40 text-text-primary"
          : "bg-background border border-accent text-text-secondary/70"
      }`}
    >
      {isCompany ? "Empresa" : "Autónomo"}
    </span>
  );
}

function ContactCard({
  contact,
  onClick,
}: {
  contact: Contact;
  onClick: () => void;
}) {
  const initials = getInitials(contact.name);
  return (
    <button
      onClick={onClick}
      className="w-full flex flex-col items-start gap-3 p-4 bg-surface border border-accent rounded-xl hover:bg-background transition-colors text-left cursor-pointer"
    >
      <div className="flex items-center justify-between w-full">
        <div className="w-10 h-10 rounded-full bg-accent/50 flex items-center justify-center shrink-0">
          <span className="text-sm font-semibold text-text-primary">
            {initials}
          </span>
        </div>
        <EntityBadge type={contact.entityType} />
      </div>
      <div className="min-w-0 w-full">
        <p className="text-sm font-semibold text-text-primary truncate">
          {contact.name}
        </p>
        {contact.email && (
          <p className="text-xs text-text-secondary/50 truncate mt-0.5">
            {contact.email}
          </p>
        )}
        {contact.taxId && (
          <p className="text-xs text-text-secondary/40 font-mono mt-2">
            {contact.taxId}
          </p>
        )}
      </div>
    </button>
  );
}

function EmptyState({
  hasSearch,
  onAdd,
}: {
  hasSearch: boolean;
  onAdd: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <Users size={36} className="text-accent mb-3" />
      <p className="text-sm font-medium text-text-primary mb-1">
        {hasSearch ? "Sin resultados" : "Sin contactos"}
      </p>
      <p className="text-xs text-text-secondary/50 mb-4">
        {hasSearch
          ? "Prueba con otro término de búsqueda."
          : "Añade tu primer contacto para empezar."}
      </p>
      {!hasSearch && (
        <button
          onClick={onAdd}
          className="inline-flex items-center gap-1.5 text-sm font-medium bg-text-primary text-surface px-4 py-2 rounded-lg hover:opacity-90 transition-opacity"
        >
          <UserPlus size={14} />
          Nuevo contacto
        </button>
      )}
    </div>
  );
}

export default function ContactsPage() {
  const navigate = useNavigate();
  const { contacts, loading, fetchContacts } = useContactStore();
  const [search, setSearch] = useState("");
  const [tab, setTab] = usePersistedTab<Tab>("tab_contacts", "all");

  useEffect(() => {
    fetchContacts();
  }, [fetchContacts]);

  const filtered = contacts.filter((c) => {
    const matchesTab =
      tab === "all" ||
      (tab === "company" && c.entityType === "company") ||
      (tab === "individual" && c.entityType === "individual");
    const q = search.toLowerCase();
    const matchesSearch =
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.taxId.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q);
    return matchesTab && matchesSearch;
  });

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 md:px-8 md:pt-[77px] md:pb-8 pb-20">
      {/* Desktop header */}
      <div className="hidden md:block mb-6">
        <h1 className="text-2xl font-bold font-display text-text-primary">
          Contactos
        </h1>
        <p className="text-sm text-text-secondary/60 mt-1">
          Gestiona tu red de clientes y colaboradores.
        </p>
      </div>

      {/* Search + add button */}
      <div className="flex items-center gap-2 mb-4">
        <div className="relative flex-1">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary/40 pointer-events-none"
          />
          <input
            type="text"
            placeholder="Buscar por nombre o CIF..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2.5 text-sm bg-surface border border-accent rounded-xl text-text-primary placeholder:text-text-secondary/40 focus:outline-none focus:ring-1 focus:ring-text-primary/20 transition-shadow"
          />
        </div>
        <button
          onClick={() => navigate("/contacts/new")}
          className="shrink-0 w-10 h-10 rounded-xl bg-text-primary flex items-center justify-center hover:opacity-80 transition-opacity"
          aria-label="Nuevo contacto"
        >
          <UserPlus size={18} className="text-surface" />
        </button>
      </div>

      {/* Mobile: count label */}
      <div className="md:hidden flex items-center justify-between mb-3">
        <span className="text-xs font-medium text-text-secondary/50 uppercase tracking-wide">
          Lista de clientes
        </span>
        <span className="text-xs text-text-secondary/40">
          {contacts.length} total
        </span>
      </div>

      {/* Desktop tabs */}
      <div className="hidden md:flex gap-0 mb-4 border-b border-accent">
        {TABS.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px ${
              tab === key
                ? "border-text-primary text-text-primary"
                : "border-transparent text-text-secondary/50 hover:text-text-primary"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Content */}
      {loading ? (
        <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))" }}>
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="bg-surface border border-accent rounded-xl p-4 animate-pulse">
              <div className="flex items-center justify-between mb-3">
                <div className="w-10 h-10 rounded-full bg-accent/40" />
                <div className="w-16 h-4 rounded bg-accent/40" />
              </div>
              <div className="w-3/4 h-4 rounded bg-accent/40 mb-2" />
              <div className="w-1/2 h-3 rounded bg-accent/30" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          hasSearch={!!search}
          onAdd={() => navigate("/contacts/new")}
        />
      ) : (
        <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))" }}>
          {filtered.map((contact) => (
            <ContactCard
              key={contact.id}
              contact={contact}
              onClick={() => navigate(`/contacts/${contact.id}`)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
