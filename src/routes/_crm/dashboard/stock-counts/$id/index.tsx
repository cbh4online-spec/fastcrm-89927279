import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const StockCountDetailPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/StockCountDetailPage")));

function RouteComponent() {
  return (
    <StockCountDetailPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/stock-counts/$id/")({
  component: RouteComponent,
});
