import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const B2BFunnelPage = lazy(() => import("@/pages/B2BFunnelPage"));

function RouteComponent() {
  return (
    <B2BFunnelPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/b2b-funnel/")({
  component: RouteComponent,
});
