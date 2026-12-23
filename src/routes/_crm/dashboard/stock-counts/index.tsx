import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const StockCountsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/StockCountsPage")));

function RouteComponent() {
  return (
    <StockCountsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/stock-counts/")({
  component: RouteComponent,
});
