import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ReportsRetention = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/ReportsRetention")));

function RouteComponent() {
  return (
    <ReportsRetention />
  );
}

export const Route = createFileRoute("/_crm/dashboard/reports/retention/")({
  component: RouteComponent,
});
