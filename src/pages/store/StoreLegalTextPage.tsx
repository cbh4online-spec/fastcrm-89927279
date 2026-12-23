import { Fragment, lazy } from "react";
import { Helmet } from "react-helmet-async";
import { ArrowLeft, Cookie, Loader2 } from "lucide-react";
import { Link, Navigate, useParams } from "@/lib/router-compat";
import { Button } from "@/components/ui/button";
import { StoreCookieConsent } from "@/components/store/StoreCookieConsent";
import { useResolveStoreWorkspace } from "@/hooks/useResolveStoreWorkspace";
import { usePublicStorePolicies } from "@/hooks/useStorePolicies";
import { usePublicStoreSettings } from "@/hooks/useStoreSettings";
import { linkifyLegalText, parseLegalText } from "@/lib/store/legalText";
import { openStoreCookiePreferences } from "@/lib/store/storeConsent";
import { shortStoreSlug } from "@/lib/store/storeShortPath";

const TITLES = {
  privacy: "Política de Privacidade",
  cookies: "Política de Cookies",
} as const;

const PLATFORM_PAGES = {
  privacy: lazy(() =>
    import("@/modules/growth-seo").then((m) => ({
      default: m.PrivacyPolicyPage,
    })),
  ),
  cookies: lazy(() =>
    import("@/modules/growth-seo").then((m) => ({
      default: m.CookiePolicyPage,
    })),
  ),
};

function LegalLine({ text }: { text: string }) {
  return (
    <>
      {linkifyLegalText(text).map((part, i) =>
        part.href ? (
          <a
            key={i}
            href={part.href}
            className="break-words underline"
            {...(part.href.startsWith("http")
              ? { target: "_blank", rel: "noopener noreferrer" }
              : {})}
          >
            {part.text}
          </a>
        ) : (
          <Fragment key={i}>{part.text}</Fragment>
        ),
      )}
    </>
  );
}

/**
 * Política de privacidade ou de cookies de UMA loja, com o texto que a própria loja escreveu
 * (Definições da Loja → Legal). Sem texto, abre a página da plataforma, como antes.
 */
export default function StoreLegalTextPage({
  page,
}: {
  page: keyof typeof TITLES;
}) {
  const { workspaceSlug } = useParams<{ workspaceSlug: string }>();
  const { workspaceId, slug, isLoading, notFound } =
    useResolveStoreWorkspace(workspaceSlug);
  const { data: settings } = usePublicStoreSettings(workspaceId || "");
  const { data: policyData } = usePublicStorePolicies(workspaceId);

  if (notFound) return <Navigate to={`/${page}`} replace />;
  if (isLoading || !policyData) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const { text, updated_at: updatedAt } = policyData.policies[page];
  if (!text && shortStoreSlug()) {
    // Com endereços curtos, /privacy já é esta página: mostra-se aqui a da plataforma.
    const PlatformPage = PLATFORM_PAGES[page];
    return <PlatformPage />;
  }
  if (!text) return <Navigate to={`/${page}`} replace />;

  const storeName = settings?.store_name || "Loja";
  const title = TITLES[page];
  return (
    <div className="min-h-screen bg-background">
      <Helmet>
        <title>{`${title} | ${storeName}`}</title>
        <meta name="description" content={`${title} da loja ${storeName}.`} />
      </Helmet>
      <main className="container mx-auto max-w-3xl px-4 py-8">
        <Link
          to={`/store/${slug || workspaceSlug}`}
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Voltar à loja
        </Link>
        <h1 className="mt-4 text-2xl font-semibold text-foreground">{title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {storeName}
          {updatedAt
            ? ` · Última atualização: ${updatedAt.split("-").reverse().join("/")}`
            : ""}
        </p>
        <div className="mt-6 space-y-3 text-sm leading-relaxed text-foreground">
          {parseLegalText(text).map((block, i) =>
            block.type === "heading" ? (
              <h2 key={i} className="pt-4 text-base font-semibold">
                {block.text}
              </h2>
            ) : block.type === "list" ? (
              <ul key={i} className="list-disc space-y-1.5 pl-5">
                {block.items.map((item, k) => (
                  <li key={k}>
                    <LegalLine text={item} />
                  </li>
                ))}
              </ul>
            ) : (
              <p key={i} className="whitespace-pre-line">
                <LegalLine text={block.text} />
              </p>
            ),
          )}
        </div>
        {page === "cookies" && (
          <Button
            variant="outline"
            className="mt-8 gap-2"
            onClick={openStoreCookiePreferences}
          >
            <Cookie className="h-4 w-4" /> Gerir cookies
          </Button>
        )}
      </main>
      <StoreCookieConsent storeSlug={slug || workspaceSlug} />
    </div>
  );
}
