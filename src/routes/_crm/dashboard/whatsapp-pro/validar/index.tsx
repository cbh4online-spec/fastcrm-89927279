import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const WhatsAppRepliesToValidatePage = lazy(() => import("@/pages/WhatsAppRepliesToValidatePage"));

function RouteComponent() {
  return (
    <WhatsAppRepliesToValidatePage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/whatsapp-pro/validar/")({
  component: RouteComponent,
});
