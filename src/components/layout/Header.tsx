import { useLocation, useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";
export default function Header() {
  const { t } = useTranslation("common");
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const pageTitles: Record<string, string> = {
    "/": t("nav.dashboard"),
    "/documents": t("nav.documents"),
    "/documents/new": t("nav.newDocument"),
    "/contacts": t("nav.contacts"),
    "/settings": t("nav.settings"),
  };

  const title = pageTitles[pathname] ?? t("app.name");

  async function handleLogout() {
    await supabase.auth.signOut();
    navigate("/login");
  }

  return (
    <header className="md:hidden sticky top-0 bg-surface border-b border-accent z-40">
      <div className="flex items-center justify-between h-14 px-4">
        <div className="w-20" />
        <span className="text-base font-semibold font-display text-text-primary">
          {title}
        </span>
        <button
          onClick={handleLogout}
          className="flex items-center justify-end w-20 text-text-secondary/40 hover:text-text-primary transition-colors"
          aria-label={t("action.logout")}
        >
          <LogOut size={18} />
        </button>
      </div>
    </header>
  );
}
