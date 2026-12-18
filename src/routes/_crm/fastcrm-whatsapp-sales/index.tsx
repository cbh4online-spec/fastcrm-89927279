import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const FastCRMWhatsAppSalesLanding = lazy(() => import("@/pages/FastCRMWhatsAppSalesLanding"));

function RouteComponent() {
  return (
    <FastCRMWhatsAppSalesLanding />
  );
}

export const Route = createFileRoute("/_crm/fastcrm-whatsapp-sales/")({
  component: RouteComponent,
});
