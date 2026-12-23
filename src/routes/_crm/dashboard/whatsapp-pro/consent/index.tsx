import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const WhatsAppConsentPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/WhatsAppConsentPage")));

function RouteComponent() {
  return (
    <WhatsAppConsentPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/whatsapp-pro/consent/")({
  component: RouteComponent,
});
