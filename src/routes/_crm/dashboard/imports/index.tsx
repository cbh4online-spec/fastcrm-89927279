import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const Imports = lazy(() => import("@/pages/Imports"));

function RouteComponent() {
  return (
    <Imports />
  );
}

export const Route = createFileRoute("/_crm/dashboard/imports/")({
  component: RouteComponent,
});
