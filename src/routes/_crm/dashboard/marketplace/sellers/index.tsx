import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const C2CSellersAdmin = lazy(() => import("@/pages/c2c/C2CSellersAdmin"));

function RouteComponent() {
  return (
    <C2CSellersAdmin />
  );
}

export const Route = createFileRoute("/_crm/dashboard/marketplace/sellers/")({
  component: RouteComponent,
});
