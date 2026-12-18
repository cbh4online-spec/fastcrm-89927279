import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const OptimizationCenterPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/OptimizationCenterPage")));

function RouteComponent() {
  return (
    <OptimizationCenterPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/optimization/")({
  component: RouteComponent,
});
