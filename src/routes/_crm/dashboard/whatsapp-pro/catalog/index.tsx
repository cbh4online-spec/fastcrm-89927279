import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const WhatsAppCatalogPage = lazy(() => import("@/pages/WhatsAppCatalogPage"));

function RouteComponent() {
  return (
    <WhatsAppCatalogPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/whatsapp-pro/catalog/")({
  component: RouteComponent,
});
