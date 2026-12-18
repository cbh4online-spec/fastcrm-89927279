import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const WhatsAppContactsImportPage = lazy(() => import("@/pages/WhatsAppContactsImportPage"));

function RouteComponent() {
  return (
    <WhatsAppContactsImportPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/whatsapp-pro/contacts-import/")({
  component: RouteComponent,
});
