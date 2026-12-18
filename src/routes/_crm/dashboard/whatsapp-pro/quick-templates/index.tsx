import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const WhatsAppQuickTemplatesPage = lazy(() => import("@/pages/WhatsAppQuickTemplatesPage"));

function RouteComponent() {
  return (
    <WhatsAppQuickTemplatesPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/whatsapp-pro/quick-templates/")({
  component: RouteComponent,
});
