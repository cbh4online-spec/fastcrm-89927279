import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const BundlesPage = lazy(() => import("@/pages/BundlesPage"));

function RouteComponent() {
  return (
    <BundlesPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/bundles/")({
  component: RouteComponent,
});
