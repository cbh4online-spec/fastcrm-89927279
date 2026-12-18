import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const WhatsAppOpsDashboard = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/WhatsAppOpsDashboard")));

function RouteComponent() {
  return (
    <WhatsAppOpsDashboard />
  );
}

export const Route = createFileRoute("/_crm/dashboard/whatsapp/ops/")({
  component: RouteComponent,
});
