import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import enCommon from "./locales/en/common.json";
import enLogin from "./locales/en/login.json";
import enDashboard from "./locales/en/dashboard.json";
import enDocuments from "./locales/en/documents.json";
import enContacts from "./locales/en/contacts.json";
import enSettings from "./locales/en/settings.json";

import esCommon from "./locales/es/common.json";
import esLogin from "./locales/es/login.json";
import esDashboard from "./locales/es/dashboard.json";
import esDocuments from "./locales/es/documents.json";
import esContacts from "./locales/es/contacts.json";
import esSettings from "./locales/es/settings.json";

const savedLang = localStorage.getItem("app-lang") ?? "es";

i18n.use(initReactI18next).init({
  resources: {
    en: {
      common: enCommon,
      login: enLogin,
      dashboard: enDashboard,
      documents: enDocuments,
      contacts: enContacts,
      settings: enSettings,
    },
    es: {
      common: esCommon,
      login: esLogin,
      dashboard: esDashboard,
      documents: esDocuments,
      contacts: esContacts,
      settings: esSettings,
    },
  },
  lng: savedLang,
  fallbackLng: "es",
  defaultNS: "common",
  interpolation: {
    escapeValue: false,
  },
});

export default i18n;
