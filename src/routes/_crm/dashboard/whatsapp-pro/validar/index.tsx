import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const WhatsAppRepliesToValidatePage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/WhatsAppRepliesToValidatePage")));

function RouteComponent() {
  return (
    <WhatsAppRepliesToValidatePage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/whatsapp-pro/validar/")({
  component: RouteComponent,
});
