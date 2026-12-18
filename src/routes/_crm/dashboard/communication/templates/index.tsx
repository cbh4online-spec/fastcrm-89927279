import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const CommunicationTemplates = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/CommunicationTemplates")));

function RouteComponent() {
  return (
    <CommunicationTemplates />
  );
}

export const Route = createFileRoute("/_crm/dashboard/communication/templates/")({
  component: RouteComponent,
});
