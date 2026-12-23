import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const WhatsAppSequenceEditorPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/WhatsAppSequenceEditorPage")));

function RouteComponent() {
  return (
    <WhatsAppSequenceEditorPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/whatsapp-pro/sequences/$id/")({
  component: RouteComponent,
});
