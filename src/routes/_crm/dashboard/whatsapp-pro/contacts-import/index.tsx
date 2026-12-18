import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const WhatsAppContactsImportPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/WhatsAppContactsImportPage")));

function RouteComponent() {
  return (
    <WhatsAppContactsImportPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/whatsapp-pro/contacts-import/")({
  component: RouteComponent,
});
