import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const FastMatchDiscoveryPage = lazy(() => import("@/pages/fastmatch/FastMatchDiscoveryPage"));

function RouteComponent() {
  return (
    <FastMatchDiscoveryPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/fastmatch/")({
  component: RouteComponent,
});
