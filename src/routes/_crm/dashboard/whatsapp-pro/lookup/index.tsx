import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const WhatsAppProContactLookup = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/whatsapp-pro/WhatsAppProContactLookup")));

function RouteComponent() {
  return (
    <WhatsAppProContactLookup />
  );
}

export const Route = createFileRoute("/_crm/dashboard/whatsapp-pro/lookup/")({
  component: RouteComponent,
});
