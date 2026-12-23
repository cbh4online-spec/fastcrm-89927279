import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const WhatsAppQuickTemplatesPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/WhatsAppQuickTemplatesPage")));

function RouteComponent() {
  return (
    <WhatsAppQuickTemplatesPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/whatsapp-pro/quick-templates/")({
  component: RouteComponent,
});
