import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const WhatsAppCatalogPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/WhatsAppCatalogPage")));

function RouteComponent() {
  return (
    <WhatsAppCatalogPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/whatsapp-pro/catalog/")({
  component: RouteComponent,
});
