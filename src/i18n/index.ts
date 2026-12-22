import i18n, { type BackendModule } from "i18next";
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

// O português vem com a aplicação; as outras línguas são pedidas só por quem as usa.
import ptCommon from './locales/pt/common.json';
import ptNav from './locales/pt/nav.json';
import ptDashboard from './locales/pt/dashboard.json';
import ptCrm from './locales/pt/crm.json';
import ptSettings from './locales/pt/settings.json';
import ptLanding from './locales/pt/landing.json';
import ptInbox from './locales/pt/inbox.json';
import ptAutomations from './locales/pt/automations.json';
import ptIntelligence from './locales/pt/intelligence.json';
import ptInvoices from './locales/pt/invoices.json';
import ptProducts from './locales/pt/products.json';
import ptAuth from './locales/pt/auth.json';
import ptReports from './locales/pt/reports.json';
import ptMeetings from './locales/pt/meetings.json';
import ptAsk from './locales/pt/ask.json';
import ptProcurement from './locales/pt/procurement.json';
import ptPerformance from './locales/pt/performance.json';
import ptMarketplace from './locales/pt/marketplace.json';
import ptSecurity from './locales/pt/security.json';
import ptBooking from './locales/pt/booking.json';
export const supportedLanguages = [
  { code: 'pt', label: 'Português', flag: '🇵🇹' },
  { code: 'en', label: 'English', flag: '🇬🇧' },
  { code: 'es', label: 'Español', flag: '🇪🇸' },
  { code: 'fr', label: 'Français', flag: '🇫🇷' },
] as const;

type Translations = Record<string, object>;

const LANGUAGE_LOADERS: Record<
  string,
  () => Promise<{ default: Translations }>
> = {
  en: () => import("./locales/en"),
  es: () => import("./locales/es"),
  fr: () => import("./locales/fr"),
};

const lazyLanguages: BackendModule = {
  type: "backend",
  init() {},
  read(language, namespace, callback) {
    const load = LANGUAGE_LOADERS[language];
    if (!load) return callback(null, {});
    load().then(
      (module) => callback(null, module.default[namespace] ?? {}),
      (error: Error) => callback(error, null),
    );
  },
};

i18n
  .use(lazyLanguages)
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    fallbackLng: 'pt',
    supportedLngs: ['pt', 'en', 'es', 'fr'],
    detection: {
      order: ['localStorage', 'navigator'],
      caches: ['localStorage'],
      lookupLocalStorage: 'i18nextLng',
    },
    ns: [
      "common",
      "nav",
      "dashboard",
      "crm",
      "settings",
      "landing",
      "inbox",
      "automations",
      "intelligence",
      "invoices",
      "products",
      "auth",
      "reports",
      "meetings",
      "ask",
      "procurement",
      "performance",
      "marketplace",
      "security",
      "booking",
    ],
    defaultNS: "common",
    interpolation: { escapeValue: false },
    partialBundledLanguages: true,
    // Enquanto outra língua chega, a página mostra o texto em português em vez de ficar à espera.
    react: { useSuspense: false },
    resources: {
      pt: {
        common: ptCommon, nav: ptNav, dashboard: ptDashboard, crm: ptCrm,
        settings: ptSettings, landing: ptLanding, inbox: ptInbox,
        automations: ptAutomations, intelligence: ptIntelligence,
        invoices: ptInvoices, products: ptProducts, auth: ptAuth, reports: ptReports, meetings: ptMeetings, ask: ptAsk,
        procurement: ptProcurement, performance: ptPerformance, marketplace: ptMarketplace, security: ptSecurity, booking: ptBooking,
      },
    },
  });

export default i18n;
