import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const RevenueRadarPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/RevenueRadarPage")));

function RouteComponent() {
  return (
    <RevenueRadarPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/revenue-radar/")({
  component: RouteComponent,
});
