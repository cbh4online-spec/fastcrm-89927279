import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ExecutiveCommandDashboard = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/ExecutiveCommandDashboard")));

function RouteComponent() {
  return (
    <ExecutiveCommandDashboard />
  );
}

export const Route = createFileRoute("/_crm/dashboard/communication/executive/")({
  component: RouteComponent,
});
