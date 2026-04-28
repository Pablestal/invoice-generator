import { lazy, Suspense } from "react";
import { createBrowserRouter } from "react-router-dom";
import AppShell from "@/components/layout/AppShell";
import ProtectedRoute from "@/components/ProtectedRoute";

const LoginPage = lazy(() => import("@/pages/Login"));
const DashboardPage = lazy(() => import("@/pages/Dashboard"));
const DocumentsPage = lazy(() => import("@/pages/Documents"));
const DocumentFormPage = lazy(() => import("@/pages/Documents/DocumentForm"));
const DocumentDetailPage = lazy(() => import("@/pages/Documents/DocumentDetail"));
const ContactsPage = lazy(() => import("@/pages/Contacts"));
const ContactFormPage = lazy(() => import("@/pages/Contacts/ContactForm"));
const SettingsPage = lazy(() => import("@/pages/Settings"));

function Lazy({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={null}>{children}</Suspense>;
}

const placeholder = (title: string) => (
  <div className="p-8">
    <h1 className="text-2xl font-display">{title}</h1>
  </div>
);

export const router = createBrowserRouter([
  {
    path: "/login",
    element: <Lazy><LoginPage /></Lazy>,
  },
  {
    path: "/",
    element: (
      <ProtectedRoute>
        <AppShell />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Lazy><DashboardPage /></Lazy> },
      { path: "documents", element: <Lazy><DocumentsPage /></Lazy> },
      { path: "documents/new", element: <Lazy><DocumentFormPage /></Lazy> },
      { path: "documents/:id", element: <Lazy><DocumentDetailPage /></Lazy> },
      { path: "documents/:id/edit", element: <Lazy><DocumentFormPage /></Lazy> },
      { path: "contacts", element: <Lazy><ContactsPage /></Lazy> },
      { path: "contacts/new", element: <Lazy><ContactFormPage /></Lazy> },
      { path: "contacts/:id", element: <Lazy><ContactFormPage /></Lazy> },
      { path: "settings", element: <Lazy><SettingsPage /></Lazy> },
    ],
  },
]);
