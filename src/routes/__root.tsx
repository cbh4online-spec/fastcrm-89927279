import { Suspense, lazy, useEffect, type ReactNode } from "react";
import type { QueryClient } from "@tanstack/react-query";
import { QueryClientProvider } from "@tanstack/react-query";
import {
  ClientOnly,
  HeadContent,
  Link,
  Outlet,
  Scripts,
  createRootRouteWithContext,
  useLocation,
  useRouter,
} from "@tanstack/react-router";
import { NuqsAdapter } from "nuqs/adapters/tanstack-router";
import { HelmetProvider } from "react-helmet-async";
import { ThemeProvider } from "next-themes";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { CustomDomainGuard } from "@/components/store/CustomDomainGuard";
import { ChunkErrorBoundary } from "@/components/ChunkErrorBoundary";
import { SeoFallback } from "@/components/seo/SeoFallback";
import { GTMProvider } from "@/modules/growth-seo/components/tracking/GTMProvider";
import { MetaPixelLoader } from "@/modules/growth-seo/components/tracking/MetaPixelLoader";
import { isStoreLocation } from "@/lib/store/storeMetaPixel";
import { reportLovableError } from "@/lib/lovable-error-reporting";
import appCss from "../styles.css?url";

// ported from main.tsx
import "../i18n";
import { initSentry } from "@/lib/sentry";
import { initPostHog } from "@/lib/posthog";
import {
  isChunkLoadError,
  markChunkRecoverySuccessful,
  recoverFromChunkError,
} from "@/lib/chunkRecovery";

// Analytics & monitoring — conditional (no-op without env vars), browser only.
if (typeof window !== "undefined") {
  initSentry();
  initPostHog();
}

const BUILD_VERSION = "v20260916-1505";

const ReactQueryDevtools = import.meta.env.DEV
  ? lazy(() =>
      import("@tanstack/react-query-devtools").then((module) => ({
        default: module.ReactQueryDevtools,
      })),
    )
  : null;

const SITE_DESCRIPTION =
  "Gerencie clientes, automatize vendas e feche mais negócios com o FastCRM. CRM inteligente com IA para PMEs portuguesas. Comece grátis hoje.";

const SOFTWARE_APPLICATION_JSON_LD =
  '{\n  "@context": "https://schema.org",\n  "@type": "SoftwareApplication",\n  "name": "FastCRM",\n  "applicationCategory": "BusinessApplication",\n  "operatingSystem": "Web",\n  "url": "https://fastcrm.metodopare.ai/",\n  "description": "CRM inteligente com IA para equipas de vendas. Gerencie clientes, automatize vendas e feche mais negócios.",\n  "image": "https://fastcrm.metodopare.ai/og-image.png",\n  "author": {\n    "@type": "Organization",\n    "name": "FastCRM",\n    "url": "https://fastcrm.metodopare.ai/"\n  },\n  "offers": [\n    {\n      "@type": "Offer",\n      "name": "FASTCRM START",\n      "price": "19",\n      "priceCurrency": "EUR",\n      "description": "19 €/utilizador/mês + 39 €/mês por empresa — CRM completo, pipeline, WhatsApp Pro e automações"\n    },\n    {\n      "@type": "Offer",\n      "name": "FASTCRM GROW",\n      "price": "19",\n      "priceCurrency": "EUR",\n      "description": "19 €/utilizador/mês + 99 €/mês por empresa — tudo do Start + IA comercial, propostas e faturação certificada, marketing"\n    },\n    {\n      "@type": "Offer",\n      "name": "FASTCRM PRO",\n      "price": "29",\n      "priceCurrency": "EUR",\n      "description": "29 €/utilizador/mês + 199 €/mês por empresa — todos os módulos: loja online, portal B2B, marketplace C2C, suporte, RH"\n    }\n  ]\n}';

// Google tag: só carrega depois de aceite a análise no aviso de cookies (RGPD)
// No domínio próprio de uma loja, fora de /store/*, ainda não se sabe de que loja é a resposta: quem carrega é o StoreMetaPixel.
// `p` repete a regra de isPlatformHost (supabase/functions/_shared/storeHost.ts).
const GA_CONSENT_SCRIPT =
  "window.dataLayer = window.dataLayer || [];\nfunction gtag(){dataLayer.push(arguments);}\ngtag('consent', 'default', { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });\nwindow.__fcLoadGA = function () {\n  if (window.__fcGALoaded) return;\n  window.__fcGALoaded = true;\n  gtag('consent', 'update', { analytics_storage: 'granted' });\n  var s = document.createElement('script');\n  s.async = true;\n  s.src = 'https://www.googletagmanager.com/gtag/js?id=G-RD0F71RQ18';\n  document.head.appendChild(s);\n  gtag('js', new Date());\n  gtag('config', 'G-RD0F71RQ18');\n};\ntry {\n  var m = /^\\/store\\/([^/]+)/.exec(location.pathname);\n  var r = document.querySelector('meta[name=\"store-root\"]');\n  if (!m && r && r.content) m = ['', r.content];\n  var c = JSON.parse(localStorage.getItem('store_cookie_consent' + (m ? ':' + m[1] : '')) || 'null');\n  var p = /^(www\\.)?fastcrm\\.metodopare\\.ai$|^localhost$|^127\\.0\\.0\\.1$|id-preview|lovableproject\\.com$|lovable\\.app$/.test(location.hostname);\n  if ((m || p) && c && c.analytics) window.__fcLoadGA();\n} catch (e) {}";

/** Letra dos títulos do portal de cliente e do login. Nas lojas não se usa, e pedi-la atrasava a abertura. */
const EDITORIAL_FONT_URL =
  "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600;700&display=swap";

function EditorialFont() {
  const { pathname } = useLocation();
  const needed = !isStoreLocation(window.location.hostname, pathname);
  useEffect(() => {
    if (!needed || document.querySelector(`link[href="${EDITORIAL_FONT_URL}"]`))
      return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = EDITORIAL_FONT_URL;
    document.head.appendChild(link);
  }, [needed]);
  return null;
}

const PageLoader = () => (
  <div className="flex items-center justify-center min-h-screen">
    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
  </div>
);

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()(
  {
    head: () => ({
      meta: [
        { charSet: "utf-8" },
        {
          name: "viewport",
          content:
            "width=device-width, initial-scale=1.0, viewport-fit=cover, maximum-scale=1.0, user-scalable=no",
        },
        { name: "apple-mobile-web-app-capable", content: "yes" },
        { name: "apple-mobile-web-app-status-bar-style", content: "default" },
        { name: "apple-mobile-web-app-title", content: "FastCRM" },
        { name: "mobile-web-app-capable", content: "yes" },
        {
          name: "theme-color",
          content: "#0A6CFF",
          media: "(prefers-color-scheme: light)",
        },
        {
          name: "theme-color",
          content: "#0B1D34",
          media: "(prefers-color-scheme: dark)",
        },
        { title: "FastCRM — CRM com IA para Equipas de Vendas em Portugal" },
        { name: "description", content: SITE_DESCRIPTION },
        { name: "build-version", content: "2026-03-13T21:30:00Z" },
        { name: "author", content: "FastCRM" },
        {
          name: "keywords",
          content:
            "CRM Portugal, software CRM, CRM com IA, gestão de clientes, pipeline de vendas",
        },
        { name: "robots", content: "index, follow" },
        // Canonical é definido por rota via react-helmet-async para evitar duplicação
        { property: "og:type", content: "website" },
        { property: "og:url", content: "https://fastcrm.metodopare.ai/" },
        {
          property: "og:title",
          content: "FastCRM — CRM com IA para Equipas de Vendas",
        },
        { property: "og:description", content: SITE_DESCRIPTION },
        {
          property: "og:image",
          content: "https://fastcrm.metodopare.ai/og/og-home.jpg",
        },
        { property: "og:image:width", content: "1200" },
        { property: "og:image:height", content: "630" },
        { property: "og:locale", content: "pt_PT" },
        { property: "og:site_name", content: "FastCRM" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:site", content: "@FastCRM" },
        {
          name: "twitter:title",
          content: "FastCRM — CRM com IA para Equipas de Vendas",
        },
        { name: "twitter:description", content: SITE_DESCRIPTION },
        {
          name: "twitter:image",
          content: "https://fastcrm.metodopare.ai/og/og-home.jpg",
        },
      ],
      links: [
        { rel: "stylesheet", href: appCss },
        { rel: "manifest", href: "/manifest.webmanifest" },
        {
          rel: "icon",
          href: "/favicon-48.png",
          type: "image/png",
          sizes: "48x48",
        },
        { rel: "apple-touch-icon", href: "/favicon-192.png" },
      ],
      scripts: [
        { type: "application/ld+json", children: SOFTWARE_APPLICATION_JSON_LD },
        { children: GA_CONSENT_SCRIPT },
      ],
    }),
    shellComponent: RootShell,
    component: RootComponent,
    notFoundComponent: NotFoundComponent,
    errorComponent: RootErrorComponent as never,
  },
);

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="pt" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        <SeoFallback />
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  // ported from main.tsx: recuperar de chunks em falta depois de uma nova publicação
  useEffect(() => {
    const onError = (e: ErrorEvent) => {
      if (isChunkLoadError(e.error ?? e.message)) void recoverFromChunkError();
    };
    const onRejection = (e: PromiseRejectionEvent) => {
      if (isChunkLoadError(e.reason)) void recoverFromChunkError();
    };
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    if (document.readyState === "complete") {
      markChunkRecoverySuccessful();
    } else {
      window.addEventListener("load", markChunkRecoverySuccessful, {
        once: true,
      });
    }
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
      window.removeEventListener("load", markChunkRecoverySuccessful);
    };
  }, []);

  // A aplicação foi escrita para o browser (sessão, armazenamento local, tema e domínio
  // lidos durante a renderização), por isso o servidor entrega só a estrutura da página
  // e o conteúdo é desenhado no browser, como antes da atualização.
  return (
    <ClientOnly fallback={<PageLoader />}>
      <HelmetProvider>
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem>
          <QueryClientProvider client={queryClient}>
            <TooltipProvider>
              <Toaster />
              <Sonner />
              <NuqsAdapter>
                <GTMProvider containerId="GTM-WLVH4TJJ">
                  <MetaPixelLoader />
                  <EditorialFont />
                  <ChunkErrorBoundary>
                    <Suspense fallback={<PageLoader />}>
                      <CustomDomainGuard>
                        <Outlet />
                      </CustomDomainGuard>
                    </Suspense>
                  </ChunkErrorBoundary>
                </GTMProvider>
              </NuqsAdapter>
            </TooltipProvider>
            {ReactQueryDevtools ? (
              <Suspense fallback={null}>
                <ReactQueryDevtools initialIsOpen={false} />
              </Suspense>
            ) : null}
          </QueryClientProvider>
        </ThemeProvider>
        <div data-build-version={BUILD_VERSION} style={{ display: "none" }} />
      </HelmetProvider>
    </ClientOnly>
  );
}

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-muted px-4">
      <div className="max-w-md text-center">
        <h1 className="mb-4 text-6xl font-bold text-primary">404</h1>
        <p className="mb-6 text-xl font-medium text-foreground">
          Página não encontrada
        </p>
        <Link
          to="/"
          className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
        >
          Página Inicial
        </Link>
      </div>
    </div>
  );
}

function RootErrorComponent({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  const router = useRouter();

  useEffect(() => {
    console.error(error);
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Algo correu mal do nosso lado. Pode tentar de novo ou voltar ao
          início.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}
