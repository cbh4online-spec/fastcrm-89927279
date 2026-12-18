import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ImpactMapPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/ImpactMapPage")));

function RouteComponent() {
  return (
    <ImpactMapPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/impact-map/")({
  component: RouteComponent,
});
