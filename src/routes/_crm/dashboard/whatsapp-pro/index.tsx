import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const WhatsAppPro = lazy(() => import("@/pages/WhatsAppPro"));

function RouteComponent() {
  return (
    <WhatsAppPro />
  );
}

export const Route = createFileRoute("/_crm/dashboard/whatsapp-pro/")({
  component: RouteComponent,
});
