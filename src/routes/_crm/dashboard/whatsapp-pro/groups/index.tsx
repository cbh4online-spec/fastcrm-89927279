import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const WhatsAppGroupsPage = lazy(() => import("@/pages/WhatsAppGroupsPage"));

function RouteComponent() {
  return (
    <WhatsAppGroupsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/whatsapp-pro/groups/")({
  component: RouteComponent,
});
