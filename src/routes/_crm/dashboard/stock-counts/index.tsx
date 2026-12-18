import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const StockCountsPage = lazy(() => import("@/pages/StockCountsPage"));

function RouteComponent() {
  return (
    <StockCountsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/stock-counts/")({
  component: RouteComponent,
});
