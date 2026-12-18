import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const WhatsAppProContactLookup = lazy(() => import("@/pages/whatsapp-pro/WhatsAppProContactLookup"));

function RouteComponent() {
  return (
    <WhatsAppProContactLookup />
  );
}

export const Route = createFileRoute("/_crm/dashboard/whatsapp-pro/lookup/")({
  component: RouteComponent,
});
