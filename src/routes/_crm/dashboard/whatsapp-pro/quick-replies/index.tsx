import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const WhatsAppQuickRepliesPage = lazy(() => import("@/pages/WhatsAppQuickRepliesPage"));

function RouteComponent() {
  return (
    <WhatsAppQuickRepliesPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/whatsapp-pro/quick-replies/")({
  component: RouteComponent,
});
