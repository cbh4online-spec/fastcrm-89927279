import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const WhatsAppScheduledPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/WhatsAppScheduledPage")));

function RouteComponent() {
  return (
    <WhatsAppScheduledPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/whatsapp-pro/scheduled/")({
  component: RouteComponent,
});
