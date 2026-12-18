import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const PublicWhatsAppConsentPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/PublicWhatsAppConsentPage")));

function RouteComponent() {
  return (
    <PublicWhatsAppConsentPage />
  );
}

export const Route = createFileRoute("/consentimento-whatsapp/")({
  component: RouteComponent,
});
