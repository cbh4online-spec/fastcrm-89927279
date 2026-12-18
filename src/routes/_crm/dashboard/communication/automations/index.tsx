import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const SmartWorkflowsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/SmartWorkflowsPage")));

function RouteComponent() {
  return (
    <SmartWorkflowsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/communication/automations/")({
  component: RouteComponent,
});
