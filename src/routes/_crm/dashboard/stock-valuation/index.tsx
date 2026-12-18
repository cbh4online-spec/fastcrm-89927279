import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const StockValuationPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/StockValuationPage")));

function RouteComponent() {
  return (
    <StockValuationPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/stock-valuation/")({
  component: RouteComponent,
});
