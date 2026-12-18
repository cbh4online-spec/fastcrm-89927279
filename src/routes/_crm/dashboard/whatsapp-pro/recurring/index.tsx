import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const WhatsAppRecurringPage = lazy(() => import("@/pages/WhatsAppRecurringPage"));

function RouteComponent() {
  return (
    <WhatsAppRecurringPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/whatsapp-pro/recurring/")({
  component: RouteComponent,
});
