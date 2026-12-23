import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const SalesForecastPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/SalesForecastPage")));

function RouteComponent() {
  return (
    <SalesForecastPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/sales-forecast/")({
  component: RouteComponent,
});
