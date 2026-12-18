import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const WhatsAppBotRulesPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/WhatsAppBotRulesPage")));

function RouteComponent() {
  return (
    <WhatsAppBotRulesPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/whatsapp-pro/bot-rules/")({
  component: RouteComponent,
});
