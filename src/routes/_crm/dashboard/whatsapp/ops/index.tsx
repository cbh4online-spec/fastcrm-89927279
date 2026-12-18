import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const WhatsAppOpsDashboard = lazy(() => import("@/pages/WhatsAppOpsDashboard"));

function RouteComponent() {
  return (
    <WhatsAppOpsDashboard />
  );
}

export const Route = createFileRoute("/_crm/dashboard/whatsapp/ops/")({
  component: RouteComponent,
});
