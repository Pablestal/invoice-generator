import { useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/store/authStore";

/**
 * Subscribes to Supabase auth state changes and syncs them into the Zustand
 * auth store. The INITIAL_SESSION event fires immediately on mount with the
 * persisted session (if any), so this also handles session restoration on refresh.
 */
export function useAuthInit() {
  const login = useAuthStore((s) => s.login);
  const logout = useAuthStore((s) => s.logout);
  const setLoading = useAuthStore((s) => s.setLoading);

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        login({
          id: session.user.id,
          email: session.user.email ?? "",
          companyName: session.user.user_metadata?.company_name,
        });
      } else {
        logout();
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, [login, logout, setLoading]);
}
