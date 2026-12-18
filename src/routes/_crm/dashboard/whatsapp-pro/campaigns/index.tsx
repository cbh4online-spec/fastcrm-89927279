import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const WhatsAppCampaignsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/WhatsAppCampaignsPage")));

function RouteComponent() {
  return (
    <WhatsAppCampaignsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/whatsapp-pro/campaigns/")({
  component: RouteComponent,
});
