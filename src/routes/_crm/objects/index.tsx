import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ObjectsHomePage = lazy(() => import("@/pages/ObjectsHomePage"));

function RouteComponent() {
  return (
    <ObjectsHomePage />
  );
}

export const Route = createFileRoute("/_crm/objects/")({
  component: RouteComponent,
});
