import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const WhatsAppSequencesPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/WhatsAppSequencesPage")));

function RouteComponent() {
  return (
    <WhatsAppSequencesPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/whatsapp-pro/sequences/")({
  component: RouteComponent,
});
