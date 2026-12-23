/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string;
  readonly VITE_SUPABASE_PROJECT_ID: string;
  readonly VITE_SUPABASE_PUBLISHABLE_KEY: string;
  readonly VITE_GOOGLE_MAPS_API_KEY?: string | undefined;
  readonly VITE_STRIPE_PUBLISHABLE_KEY?: string | undefined;
  readonly VITE_SENTRY_DSN?: string | undefined;
  readonly VITE_POSTHOG_KEY?: string | undefined;
  readonly VITE_POSTHOG_HOST?: string | undefined;
  readonly VITE_APP_VERSION?: string | undefined;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
