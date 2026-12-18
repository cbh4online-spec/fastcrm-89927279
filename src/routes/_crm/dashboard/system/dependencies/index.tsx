import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const DependenciesPage = lazy(() => import("@/pages/dashboard/system/DependenciesPage"));

function RouteComponent() {
  return (
    <DependenciesPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/system/dependencies/")({
  component: RouteComponent,
});
