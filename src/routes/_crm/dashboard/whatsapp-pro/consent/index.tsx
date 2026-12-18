import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const WhatsAppConsentPage = lazy(() => import("@/pages/WhatsAppConsentPage"));

function RouteComponent() {
  return (
    <WhatsAppConsentPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/whatsapp-pro/consent/")({
  component: RouteComponent,
});
