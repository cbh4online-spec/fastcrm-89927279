import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const StockValuationPage = lazy(() => import("@/pages/StockValuationPage"));

function RouteComponent() {
  return (
    <StockValuationPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/stock-valuation/")({
  component: RouteComponent,
});
