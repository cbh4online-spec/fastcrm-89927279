import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const Leads = lazy(() => import("@/pages/Leads"));

function RouteComponent() {
  return (
    <Leads />
  );
}

export const Route = createFileRoute("/_crm/dashboard/leads/")({
  component: RouteComponent,
});
