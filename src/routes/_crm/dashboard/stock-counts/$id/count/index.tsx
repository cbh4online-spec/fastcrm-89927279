import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const StockCountModePage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/StockCountModePage")));

function RouteComponent() {
  return (
    <StockCountModePage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/stock-counts/$id/count/")({
  component: RouteComponent,
});
