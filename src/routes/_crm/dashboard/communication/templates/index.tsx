import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const CommunicationTemplates = lazy(() => import("@/pages/CommunicationTemplates"));

function RouteComponent() {
  return (
    <CommunicationTemplates />
  );
}

export const Route = createFileRoute("/_crm/dashboard/communication/templates/")({
  component: RouteComponent,
});
