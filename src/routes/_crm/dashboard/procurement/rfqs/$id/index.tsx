import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const RFQDetailPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/procurement/RFQDetailPage")));

function RouteComponent() {
  return (
    <RFQDetailPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/procurement/rfqs/$id/")({
  component: RouteComponent,
});
