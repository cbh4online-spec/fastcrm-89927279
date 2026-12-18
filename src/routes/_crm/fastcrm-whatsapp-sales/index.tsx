import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const FastCRMWhatsAppSalesLanding = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/FastCRMWhatsAppSalesLanding")));

function RouteComponent() {
  return (
    <FastCRMWhatsAppSalesLanding />
  );
}

export const Route = createFileRoute("/_crm/fastcrm-whatsapp-sales/")({
  component: RouteComponent,
});
