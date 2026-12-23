import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const StoreAnalyticsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/StoreAnalyticsPage")));

function RouteComponent() {
  return (
    <StoreAnalyticsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/store-analytics/")({
  component: RouteComponent,
});
