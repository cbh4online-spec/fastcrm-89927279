import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const WhatsAppThrottlePage = lazy(() => import("@/pages/WhatsAppThrottlePage"));

function RouteComponent() {
  return (
    <WhatsAppThrottlePage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/whatsapp-pro/throttle/")({
  component: RouteComponent,
});
