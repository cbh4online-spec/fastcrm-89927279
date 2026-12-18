import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const BuilderHubPage = lazy(() => import("@/pages/builder/BuilderHubPage"));

function RouteComponent() {
  return (
    <BuilderHubPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/builder/")({
  component: RouteComponent,
});
