import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ProcurementProjectDetailPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/procurement/ProcurementProjectDetailPage")));

function RouteComponent() {
  return (
    <ProcurementProjectDetailPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/procurement/projects/$id/")({
  component: RouteComponent,
});
