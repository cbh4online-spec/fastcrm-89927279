import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const WhatsAppAnalyticsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/WhatsAppAnalyticsPage")));

function RouteComponent() {
  return (
    <WhatsAppAnalyticsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/whatsapp-pro/analytics/")({
  component: RouteComponent,
});
