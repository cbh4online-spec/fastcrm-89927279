import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ProcurementNeedsBoardPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/procurement/ProcurementNeedsBoardPage")));

function RouteComponent() {
  return (
    <ProcurementNeedsBoardPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/procurement/needs/")({
  component: RouteComponent,
});
