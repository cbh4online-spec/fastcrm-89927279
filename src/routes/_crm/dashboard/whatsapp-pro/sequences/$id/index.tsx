import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const WhatsAppSequenceEditorPage = lazy(() => import("@/pages/WhatsAppSequenceEditorPage"));

function RouteComponent() {
  return (
    <WhatsAppSequenceEditorPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/whatsapp-pro/sequences/$id/")({
  component: RouteComponent,
});
