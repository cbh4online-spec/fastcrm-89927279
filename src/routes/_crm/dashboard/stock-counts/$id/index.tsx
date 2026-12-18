import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const StockCountDetailPage = lazy(() => import("@/pages/StockCountDetailPage"));

function RouteComponent() {
  return (
    <StockCountDetailPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/stock-counts/$id/")({
  component: RouteComponent,
});
