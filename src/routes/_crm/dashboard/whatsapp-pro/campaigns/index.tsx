import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const WhatsAppCampaignsPage = lazy(() => import("@/pages/WhatsAppCampaignsPage"));

function RouteComponent() {
  return (
    <WhatsAppCampaignsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/whatsapp-pro/campaigns/")({
  component: RouteComponent,
});
