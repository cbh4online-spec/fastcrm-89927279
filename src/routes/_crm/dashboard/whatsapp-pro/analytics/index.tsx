import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const WhatsAppAnalyticsPage = lazy(() => import("@/pages/WhatsAppAnalyticsPage"));

function RouteComponent() {
  return (
    <WhatsAppAnalyticsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/whatsapp-pro/analytics/")({
  component: RouteComponent,
});
