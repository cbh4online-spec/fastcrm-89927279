import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const WhatsAppBotRulesPage = lazy(() => import("@/pages/WhatsAppBotRulesPage"));

function RouteComponent() {
  return (
    <WhatsAppBotRulesPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/whatsapp-pro/bot-rules/")({
  component: RouteComponent,
});
