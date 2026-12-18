import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const C2CPublicLinksManager = lazy(() => import("@/pages/c2c/C2CPublicLinksManager"));

function RouteComponent() {
  return (
    <C2CPublicLinksManager />
  );
}

export const Route = createFileRoute("/_crm/dashboard/c2c/public-links/")({
  component: RouteComponent,
});
