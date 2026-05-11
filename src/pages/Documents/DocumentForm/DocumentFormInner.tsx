import { useEffect } from "react";
import { ArrowLeft } from "lucide-react";
import { useNavigate, useBlocker } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useDocumentForm } from "./hooks/useDocumentForm";
import DocumentHeader from "./components/DocumentHeader";
import ClientSection from "./components/ClientSection";
import LineItemsSection from "./components/LineItemsSection";
import TotalsPanel from "./components/TotalsPanel";
import NewClientDialog from "./components/NewClientDialog";
import FillFromImageButton from "./components/FillFromImageButton";


export default function DocumentFormInner({ editId }: { editId?: string }) {
  const navigate = useNavigate();
  const { t } = useTranslation("documents");
  const form = useDocumentForm(editId);

  const blocker = useBlocker(form.isDirty && !form.saving);

  const shouldWarnBeforeUnload = form.isDirty && !form.saving;
  useEffect(() => {
    if (!shouldWarnBeforeUnload) return;
    const handler = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [shouldWarnBeforeUnload]);

  if (form.loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-6 md:px-8 md:pt-[77px] animate-pulse space-y-4">
        <div className="h-5 w-5 bg-accent/30 rounded" />
        <div className="h-8 w-56 bg-accent/30 rounded" />
        <div className="bg-surface rounded-xl border border-accent p-6 space-y-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-10 bg-accent/20 rounded" />
          ))}
        </div>
      </div>
    );
  }

  if (form.loadError) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-6 md:px-8 md:pt-[77px]">
        <button
          onClick={() => navigate("/documents")}
          className="text-text-secondary/50 hover:text-text-primary transition-colors cursor-pointer mb-4 inline-flex"
        >
          <ArrowLeft size={20} />
        </button>
        <p className="text-sm text-red-500">{form.loadError}</p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 md:px-8 md:pt-[77px] md:pb-8 pb-16 space-y-5">
      {/* Back + title */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate("/documents")}
          className="text-text-secondary/50 hover:text-text-primary transition-colors cursor-pointer"
        >
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-xl font-bold font-display text-text-primary">
          {form.isNew ? form.t("new") : form.t("edit")}
        </h1>
      </div>

      <DocumentHeader
        docType={form.docType}
        number={form.number}
        issueDate={form.issueDate}
        originQuote={form.originQuote}
        originQuoteReadonly={form.originQuoteReadonly}
        errors={form.errors}
        onDocTypeChange={form.handleDocTypeChange}
        onNumberChange={form.handleNumberChange}
        onIssueDateChange={form.handleIssueDateChange}
        onOriginQuoteSelect={form.handleOriginQuoteSelect}
        onOriginQuoteClear={form.handleOriginQuoteClear}
        t={form.t}
      />

      <div className="bg-surface rounded-xl border border-accent px-4 py-4 sm:px-6">
        <FillFromImageButton onFill={form.handleGeminiFill} />
      </div>

      <ClientSection
        contact={form.contact}
        clientSearch={form.clientSearch}
        clientResults={form.clientResults}
        showDropdown={form.showDropdown}
        searchLoading={form.searchLoading}
        contactError={form.errors.contact}
        searchRef={form.searchRef}
        onSearchChange={form.handleSearchChange}
        onSelectContact={form.selectContact}
        onClearContact={form.clearContact}
        onShowNewClientDialog={() => form.setShowNewClientDialog(true)}
        onShowEditClientDialog={() => form.setShowEditClientDialog(true)}
        t={form.t}
      />

      <LineItemsSection
        lines={form.lines}
        errors={form.errors}
        onUpdateLine={form.updateLine}
        onDeleteLine={form.deleteLine}
        onAddLine={form.addLine}
        t={form.t}
      />

      <TotalsPanel
        notes={form.notes}
        discountPercent={form.discountPercent}
        lineSubtotal={form.lineSubtotal}
        discountAmount={form.discountAmount}
        subtotal={form.subtotal}
        taxAmount={form.taxAmount}
        total={form.total}
        taxRate={form.taxRate}
        onNotesChange={form.handleNotesChange}
        onDiscountChange={form.handleDiscountChange}
        t={form.t}
      />

      {/* Save button (desktop) */}
      {form.saveError && (
        <p className="text-sm text-red-500 text-center">{form.saveError}</p>
      )}

      <div className="hidden sm:flex justify-end">
        <button
          type="button"
          onClick={form.handleSave}
          disabled={form.saving}
          className="inline-flex items-center gap-2 bg-text-primary text-surface text-sm font-medium px-6 py-2.5 rounded-lg hover:opacity-90 transition-opacity disabled:opacity-60 cursor-pointer"
        >
          {form.saving ? form.t("actions.saving") : form.t("actions.save")}
        </button>
      </div>

      {/* Save button (mobile, floating) */}
      <div className="sm:hidden fixed bottom-20 right-4 z-40">
        {form.saveError && (
          <p className="text-xs text-red-500 text-right mb-1">
            {form.saveError}
          </p>
        )}
        <button
          type="button"
          onClick={form.handleSave}
          disabled={form.saving}
          className="inline-flex items-center gap-2 bg-text-primary text-surface text-sm font-medium px-5 py-2.5 rounded-full shadow-lg hover:opacity-90 transition-opacity disabled:opacity-60 cursor-pointer"
        >
          {form.saving ? form.t("actions.saving") : form.t("actions.save")}
        </button>
      </div>

      {/* New client dialog */}
      {form.showNewClientDialog && (
        <NewClientDialog
          onSave={form.handleNewClientSave}
          onClose={() => {
            form.setShowNewClientDialog(false);
            form.setNewClientInitialData(undefined);
          }}
          initialData={form.newClientInitialData}
          t={form.t}
          tContacts={form.tContacts}
        />
      )}

      {/* Edit client dialog */}
      {form.showEditClientDialog && form.contact && (
        <NewClientDialog
          mode="edit"
          initialData={{
            name: form.contact.name,
            entityType: form.contact.entityType,
            taxId: form.contact.taxId,
            street: form.contact.street,
            city: form.contact.city,
            province: form.contact.province,
            postalCode: form.contact.postalCode,
            email: form.contact.email,
            phone: form.contact.phone,
          }}
          onSave={form.handleEditClientSave}
          onClose={() => form.setShowEditClientDialog(false)}
          t={form.t}
          tContacts={form.tContacts}
        />
      )}

      {/* Discard confirmation dialog */}
      {blocker.state === "blocked" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-surface rounded-2xl shadow-xl p-6 w-full max-w-sm mx-4 space-y-4">
            <p className="text-sm text-text-primary">{t("discardDialog.message")}</p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => blocker.reset()}
                className="px-4 py-2 text-sm font-medium text-text-primary bg-background border border-accent rounded-xl hover:bg-accent/20 transition-colors cursor-pointer"
              >
                {t("discardDialog.cancel")}
              </button>
              <button
                onClick={() => blocker.proceed()}
                className="px-4 py-2 text-sm font-medium text-surface bg-red-600 rounded-xl hover:bg-red-700 transition-colors cursor-pointer"
              >
                {t("discardDialog.discard")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
