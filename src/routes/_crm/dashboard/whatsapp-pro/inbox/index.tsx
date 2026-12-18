import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const WhatsAppInboxPage = lazy(() => import("@/pages/WhatsAppInboxPage"));

function RouteComponent() {
  return (
    <WhatsAppInboxPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/whatsapp-pro/inbox/")({
  component: RouteComponent,
});
