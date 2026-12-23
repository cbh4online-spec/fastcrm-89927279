import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const WhatsAppTemplatesPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/WhatsAppTemplatesPage")));

function RouteComponent() {
  return (
    <WhatsAppTemplatesPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/whatsapp-pro/templates/")({
  component: RouteComponent,
});
