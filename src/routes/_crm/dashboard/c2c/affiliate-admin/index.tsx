import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const C2CAffiliateAdmin = lazy(() => import("@/pages/c2c/C2CAffiliateAdmin"));

function RouteComponent() {
  return (
    <C2CAffiliateAdmin />
  );
}

export const Route = createFileRoute("/_crm/dashboard/c2c/affiliate-admin/")({
  component: RouteComponent,
});
