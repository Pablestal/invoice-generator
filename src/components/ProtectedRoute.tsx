import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuthStore } from "@/store/authStore";

export default function ProtectedRoute({ children }: { children: ReactNode }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isLoading = useAuthStore((s) => s.isLoading);

  // Wait for the initial Supabase session check before deciding to redirect.
  // Without this, a page refresh would flash-redirect to /login.
  if (isLoading) return null;

  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <>{children}</>;
}
