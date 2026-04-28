import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  FileText,
  Plus,
  Users,
  Settings,
  LogOut,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuthStore } from "@/store/authStore";
import { supabase } from "@/lib/supabase";
export default function Sidebar() {
  const { t } = useTranslation("common");
  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();

  const navItems = [
    { to: "/", label: t("nav.dashboard"), icon: LayoutDashboard, end: true },
    { to: "/documents", label: t("nav.documents"), icon: FileText, end: true },
    { to: "/contacts", label: t("nav.contacts"), icon: Users, end: false },
    { to: "/settings", label: t("nav.settings"), icon: Settings, end: false },
  ];

  async function handleLogout() {
    await supabase.auth.signOut();
    navigate("/login");
  }

  return (
    <aside className="hidden md:flex flex-col w-64 h-screen bg-surface border-r border-accent shrink-0">
      <div className="p-6 border-b border-accent">
        <span className="text-xl font-display font-bold text-text-primary">
          {t("app.name")}
        </span>
      </div>

      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {navItems.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                isActive
                  ? "bg-accent text-text-primary font-medium"
                  : "text-text-secondary/70 hover:bg-background hover:text-text-primary"
              }`
            }
          >
            <Icon size={18} />
            <span className="text-sm">{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-accent space-y-2">
        <NavLink
          to="/documents/new"
          className="flex items-center justify-center gap-2 w-full px-3 py-2 rounded-lg bg-text-primary text-surface text-sm font-medium hover:opacity-90 transition-opacity cursor-pointer"
        >
          <Plus size={15} />
          {t("nav.newDocument")}
        </NavLink>
      </div>

      <div className="p-4 border-t border-accent space-y-2">
        <div className="flex items-center gap-3 px-3 py-2">
          <div className="w-8 h-8 rounded-full bg-accent flex items-center justify-center text-sm font-medium text-text-primary shrink-0">
            {user?.email?.[0]?.toUpperCase() ?? "U"}
          </div>
          <span className="text-sm text-text-secondary/70 truncate flex-1">
            {user?.email ?? "User"}
          </span>
          <button
            onClick={handleLogout}
            className="text-text-secondary/40 hover:text-text-primary transition-colors shrink-0 cursor-pointer"
            aria-label={t("action.logout")}
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </aside>
  );
}
