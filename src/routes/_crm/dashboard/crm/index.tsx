import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const Crm = lazy(() => import("@/pages/Crm"));

function RouteComponent() {
  return (
    <Crm />
  );
}

export const Route = createFileRoute("/_crm/dashboard/crm/")({
  component: RouteComponent,
});
