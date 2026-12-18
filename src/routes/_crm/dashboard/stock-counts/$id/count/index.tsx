import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const StockCountModePage = lazy(() => import("@/pages/StockCountModePage"));

function RouteComponent() {
  return (
    <StockCountModePage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/stock-counts/$id/count/")({
  component: RouteComponent,
});
