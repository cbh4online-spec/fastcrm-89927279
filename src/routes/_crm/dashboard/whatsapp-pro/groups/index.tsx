import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const WhatsAppGroupsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/WhatsAppGroupsPage")));

function RouteComponent() {
  return (
    <WhatsAppGroupsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/whatsapp-pro/groups/")({
  component: RouteComponent,
});
