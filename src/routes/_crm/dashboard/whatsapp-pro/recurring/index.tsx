import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const WhatsAppRecurringPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/WhatsAppRecurringPage")));

function RouteComponent() {
  return (
    <WhatsAppRecurringPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/whatsapp-pro/recurring/")({
  component: RouteComponent,
});
