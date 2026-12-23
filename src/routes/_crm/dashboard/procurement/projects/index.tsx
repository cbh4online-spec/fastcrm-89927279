import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ProcurementProjectsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/procurement/ProcurementProjectsPage")));

function RouteComponent() {
  return (
    <ProcurementProjectsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/procurement/projects/")({
  component: RouteComponent,
});
