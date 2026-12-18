import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const C2CDisputesPage = lazy(() => import("@/pages/c2c/C2CDisputesPage"));

function RouteComponent() {
  return (
    <C2CDisputesPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/c2c/disputes/")({
  component: RouteComponent,
});
