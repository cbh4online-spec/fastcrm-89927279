import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const Companies = lazy(() => import("@/pages/Companies"));

function RouteComponent() {
  return (
    <Companies />
  );
}

export const Route = createFileRoute("/_crm/dashboard/companies/")({
  component: RouteComponent,
});
