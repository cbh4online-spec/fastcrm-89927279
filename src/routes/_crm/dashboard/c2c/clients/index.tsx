import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const C2CClientsManagement = lazy(() => import("@/pages/c2c/C2CClientsManagement"));

function RouteComponent() {
  return (
    <C2CClientsManagement />
  );
}

export const Route = createFileRoute("/_crm/dashboard/c2c/clients/")({
  component: RouteComponent,
});
