import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Box, Eye, EyeOff } from "lucide-react";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/store/authStore";
import LanguageSelector from "@/components/LanguageSelector";

export default function LoginPage() {
  const { t } = useTranslation("login");
  const navigate = useNavigate();
  const login = useAuthStore((s) => s.login);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const { data, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    setLoading(false);

    if (authError || !data.user) {
      setError(t("error"));
      return;
    }

    login({
      id: data.user.id,
      email: data.user.email ?? "",
      companyName: data.user.user_metadata?.company_name,
    });
    navigate("/");
  }

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-between py-10 px-4">
      {/* Top: language selector */}
      <div className="w-full max-w-sm flex justify-end">
        <LanguageSelector />
      </div>

      {/* Logo + app name */}
      <div className="flex flex-col items-center gap-4">
        <div className="w-14 h-14 bg-surface rounded-2xl shadow-sm flex items-center justify-center">
          <Box size={28} className="text-text-primary" strokeWidth={1.5} />
        </div>
        <div className="flex flex-col items-center gap-1">
          <span className="text-3xl font-display font-bold tracking-widest text-text-primary uppercase">
            Invoice Gen
          </span>
          <span className="text-xs font-sans tracking-[0.25em] text-text-secondary/50 uppercase">
            {t("tagline")}
          </span>
        </div>
      </div>

      {/* Form card */}
      <div className="w-full max-w-sm bg-surface rounded-2xl p-8 shadow-sm">
        <div className="mb-6 text-center">
          <h1 className="text-xl font-display font-semibold text-text-primary">
            {t("title")}
          </h1>
          <p className="mt-1 text-sm text-accent-foreground/70">
            {t("subtitle")}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="email"
              className="text-[10px] font-sans font-semibold tracking-widest text-text-secondary/60 uppercase"
            >
              {t("email")}
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              placeholder={t("emailPlaceholder")}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full rounded-lg bg-background border border-accent px-4 py-2.5 text-sm text-text-primary placeholder:text-text-secondary/30 outline-none focus:ring-2 focus:ring-accent transition"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="password"
              className="text-[10px] font-sans font-semibold tracking-widest text-text-secondary/60 uppercase"
            >
              {t("password")}
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full rounded-lg bg-background border border-accent px-4 py-2.5 pr-10 text-sm text-text-primary placeholder:text-text-secondary/30 outline-none focus:ring-2 focus:ring-accent transition"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary/40 hover:text-text-secondary transition-colors"
                aria-label={showPassword ? t("hidePassword") : t("showPassword")}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {error && (
            <p className="text-xs text-destructive text-center">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-text-primary text-surface font-display font-semibold py-3 text-sm tracking-wide transition-opacity hover:opacity-80 disabled:opacity-50 mt-1"
          >
            {loading ? t("submitting") : t("submit")}
          </button>
        </form>

        <div className="mt-5 text-center">
          <a
            href="#"
            className="text-xs text-text-secondary/50 hover:text-text-primary transition-colors"
          >
            {t("forgotPassword")}
          </a>
        </div>
      </div>

      {/* Footer */}
      <p className="text-[10px] tracking-widest text-text-secondary/30 uppercase text-center">
        {t("footer")}
      </p>
    </div>
  );
}
