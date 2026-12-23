import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const CostGuardPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/CostGuardPage")));

function RouteComponent() {
  return (
    <CostGuardPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/communication/cost-guard/")({
  component: RouteComponent,
});
