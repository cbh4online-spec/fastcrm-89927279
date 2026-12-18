import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const CustomerLifecyclePage = lazy(() => import("@/pages/CustomerLifecyclePage"));

function RouteComponent() {
  return (
    <CustomerLifecyclePage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/lifecycle/")({
  component: RouteComponent,
});
