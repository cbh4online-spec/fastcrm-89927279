import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const DataModelPage = lazy(() => import("@/pages/DataModelPage"));

function RouteComponent() {
  return (
    <DataModelPage />
  );
}

export const Route = createFileRoute("/_crm/settings/data-model/")({
  component: RouteComponent,
});
