import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const WhatsAppSegmentsPage = lazy(() => import("@/pages/WhatsAppSegmentsPage"));

function RouteComponent() {
  return (
    <WhatsAppSegmentsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/whatsapp-pro/segments/")({
  component: RouteComponent,
});
