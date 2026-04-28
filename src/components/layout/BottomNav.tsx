import { NavLink, useNavigate } from "react-router-dom";
import { LayoutDashboard, FileText, Users, Settings, Plus } from "lucide-react";
import { useTranslation } from "react-i18next";

export default function BottomNav() {
  const { t } = useTranslation("common"); // used for aria-label only
  const navigate = useNavigate();

  const leftItems = [
    { to: "/", label: t("nav.dashboard"), icon: LayoutDashboard, end: true },
    { to: "/documents", label: t("nav.documents"), icon: FileText, end: true },
  ];

  const rightItems = [
    { to: "/contacts", label: t("nav.contacts"), icon: Users },
    { to: "/settings", label: t("nav.settings"), icon: Settings },
  ];

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-surface border-t border-accent z-50">
      <div className="flex items-center justify-around h-16 px-2">
        {leftItems.map(({ to, label: ariaLabel, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            aria-label={ariaLabel}
            className={({ isActive }) =>
              `flex items-center justify-center px-4 py-1 transition-colors ${
                isActive ? "text-text-primary" : "text-text-secondary/50"
              }`
            }
          >
            <Icon size={22} />
          </NavLink>
        ))}

        <button
          onClick={() => navigate("/documents/new")}
          className="flex items-center justify-center w-12 h-12 rounded-full bg-text-primary shadow-md -mt-6 transition-opacity hover:opacity-80"
          aria-label={t("nav.newDocument")}
        >
          <Plus size={22} className="text-surface" />
        </button>

        {rightItems.map(({ to, label: ariaLabel, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            aria-label={ariaLabel}
            className={({ isActive }) =>
              `flex items-center justify-center px-4 py-1 transition-colors ${
                isActive ? "text-text-primary" : "text-text-secondary/50"
              }`
            }
          >
            <Icon size={22} />
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
