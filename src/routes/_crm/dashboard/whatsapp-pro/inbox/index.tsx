import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const WhatsAppInboxPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/WhatsAppInboxPage")));

function RouteComponent() {
  return (
    <WhatsAppInboxPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/whatsapp-pro/inbox/")({
  component: RouteComponent,
});
