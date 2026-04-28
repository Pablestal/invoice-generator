import { Search, UserPlus, X } from "lucide-react";
import type { Contact } from "@/types/contact";
import { inputClass } from "../utils";

function ContactCard({
  contact,
  onClear,
  onEdit,
  t,
}: {
  contact: Contact;
  onClear: () => void;
  onEdit: () => void;
  t: (k: string) => string;
}) {
  return (
    <div className="flex items-start justify-between gap-3 bg-background rounded-lg border border-accent px-4 py-3">
      <div className="min-w-0">
        <p className="text-sm font-medium text-text-primary truncate">
          {contact.name}
        </p>
        <div className="flex flex-col gap-y-0.5 mt-1">
          {contact.street && (
            <p className="text-xs text-text-secondary/60">{contact.street}</p>
          )}
          {(contact.postalCode || contact.city || contact.province) && (
            <p className="text-xs text-text-secondary/60">
              {[contact.postalCode, contact.city, contact.province]
                .filter(Boolean)
                .join(" · ")}
            </p>
          )}
          {contact.taxId && (
            <p className="text-xs text-text-secondary/60">{contact.taxId}</p>
          )}
        </div>
      </div>
      <div className="shrink-0 flex gap-1.5">
        <button
          type="button"
          onClick={onEdit}
          className="text-xs text-text-secondary/50 hover:text-text-primary border border-accent rounded px-2 py-1 transition-colors cursor-pointer"
        >
          {t("editClient")}
        </button>
        <button
          type="button"
          onClick={onClear}
          className="text-xs text-text-secondary/50 hover:text-text-primary border border-accent rounded px-2 py-1 transition-colors cursor-pointer"
        >
          {t("removeClient")}
        </button>
      </div>
    </div>
  );
}

export default function ClientSection({
  contact,
  clientSearch,
  clientResults,
  showDropdown,
  searchLoading,
  contactError,
  searchRef,
  onSearchChange,
  onSelectContact,
  onClearContact,
  onShowNewClientDialog,
  onShowEditClientDialog,
  t,
}: {
  contact: Contact | null;
  clientSearch: string;
  clientResults: Contact[];
  showDropdown: boolean;
  searchLoading: boolean;
  contactError?: string;
  searchRef: React.RefObject<HTMLDivElement>;
  onSearchChange: (value: string) => void;
  onSelectContact: (c: Contact) => void;
  onClearContact: () => void;
  onShowNewClientDialog: () => void;
  onShowEditClientDialog: () => void;
  t: (k: string) => string;
}) {
  return (
    <div className="bg-surface rounded-xl border border-accent p-4 sm:p-6">
      <p className="text-xs font-medium text-text-secondary/50 uppercase tracking-wide mb-3">
        {t("client")}
      </p>

      {contact ? (
        <ContactCard
          contact={contact}
          onClear={onClearContact}
          onEdit={onShowEditClientDialog}
          t={t}
        />
      ) : (
        <div ref={searchRef} className="relative">
          <div className="flex items-center gap-2">
            {/* Search input */}
            <div className="relative flex-1">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary/40 pointer-events-none"
              />
              <input
                className={`${inputClass} pl-9 pr-8`}
                value={clientSearch}
                placeholder={t("searchClient")}
                onChange={(e) => onSearchChange(e.target.value)}
                onFocus={() => clientSearch && onSearchChange(clientSearch)}
              />
              {clientSearch &&
                (searchLoading ? (
                  <span className="absolute right-2.5 top-1/2 -translate-y-1/2 size-3.5 rounded-full border-2 border-accent border-t-text-secondary/40 animate-spin" />
                ) : (
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      onSearchChange("");
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-secondary/40 hover:text-text-primary transition-colors cursor-pointer"
                  >
                    <X size={14} />
                  </button>
                ))}

              {showDropdown && !searchLoading && (
                <div className="absolute z-20 top-full left-0 right-0 mt-1 bg-surface border border-accent rounded-xl shadow-lg overflow-hidden">
                  {clientResults.length > 0 ? (
                    <ul>
                      {clientResults.map((c) => (
                        <li key={c.id}>
                          <button
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              onSelectContact(c);
                            }}
                            className="w-full text-left px-4 py-2.5 hover:bg-background transition-colors cursor-pointer"
                          >
                            <p className="text-sm font-medium text-text-primary">
                              {c.name}
                            </p>
                            {(c.taxId || c.email) && (
                              <p className="text-xs text-text-secondary/50">
                                {[c.taxId, c.email].filter(Boolean).join(" · ")}
                              </p>
                            )}
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : clientSearch.trim() ? (
                    <div className="px-4 py-3 text-sm text-text-secondary/50">
                      {t("noClientResults")}
                    </div>
                  ) : null}
                </div>
              )}
            </div>

            {/* Create client button */}
            <button
              type="button"
              onClick={onShowNewClientDialog}
              className="shrink-0 inline-flex items-center gap-1.5 border border-accent rounded-lg px-3 py-2 text-sm text-text-secondary/70 hover:text-text-primary hover:border-text-primary/20 transition-colors cursor-pointer"
            >
              <UserPlus size={14} />
              <span className="hidden sm:inline">{t("createNewClient")}</span>
            </button>
          </div>
        </div>
      )}

      {contactError && (
        <p className="text-xs text-red-500 mt-2">{contactError}</p>
      )}
    </div>
  );
}
