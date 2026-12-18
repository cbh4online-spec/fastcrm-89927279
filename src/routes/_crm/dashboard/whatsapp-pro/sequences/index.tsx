import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const WhatsAppSequencesPage = lazy(() => import("@/pages/WhatsAppSequencesPage"));

function RouteComponent() {
  return (
    <WhatsAppSequencesPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/whatsapp-pro/sequences/")({
  component: RouteComponent,
});
