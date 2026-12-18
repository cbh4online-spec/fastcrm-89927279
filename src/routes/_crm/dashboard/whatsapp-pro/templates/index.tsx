import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const WhatsAppTemplatesPage = lazy(() => import("@/pages/WhatsAppTemplatesPage"));

function RouteComponent() {
  return (
    <WhatsAppTemplatesPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/whatsapp-pro/templates/")({
  component: RouteComponent,
});
