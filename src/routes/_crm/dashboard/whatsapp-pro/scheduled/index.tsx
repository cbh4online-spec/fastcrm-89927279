import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const WhatsAppScheduledPage = lazy(() => import("@/pages/WhatsAppScheduledPage"));

function RouteComponent() {
  return (
    <WhatsAppScheduledPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/whatsapp-pro/scheduled/")({
  component: RouteComponent,
});
