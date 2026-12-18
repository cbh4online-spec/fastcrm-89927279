import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ObjectListPage = lazy(() => import("@/pages/ObjectListPage"));

function RouteComponent() {
  return (
    <ObjectListPage />
  );
}

export const Route = createFileRoute("/_crm/objects/$type/")({
  component: RouteComponent,
});
