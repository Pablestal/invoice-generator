import { useTranslation } from "react-i18next";

export default function LanguageSelector() {
  const { i18n } = useTranslation();
  const current = i18n.language.startsWith("es") ? "es" : "en";

  function change(lang: string) {
    i18n.changeLanguage(lang);
    localStorage.setItem("app-lang", lang);
  }

  return (
    <div className="flex items-center gap-1 text-xs font-sans font-medium tracking-wider">
      <button
        onClick={() => change("es")}
        className={`transition-colors ${
          current === "es"
            ? "text-text-primary"
            : "text-text-secondary/35 hover:text-text-secondary/70"
        }`}
      >
        ES
      </button>
      <span className="text-text-secondary/25">·</span>
      <button
        onClick={() => change("en")}
        className={`transition-colors ${
          current === "en"
            ? "text-text-primary"
            : "text-text-secondary/35 hover:text-text-secondary/70"
        }`}
      >
        EN
      </button>
    </div>
  );
}
