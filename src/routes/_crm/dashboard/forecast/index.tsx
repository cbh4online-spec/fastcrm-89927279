import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ForecastCenterPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/ForecastCenterPage")));

function RouteComponent() {
  return (
    <ForecastCenterPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/forecast/")({
  component: RouteComponent,
});
