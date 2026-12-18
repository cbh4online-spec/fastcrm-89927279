import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const C2CCreateListing = lazy(() => import("@/pages/c2c/C2CCreateListing"));

function RouteComponent() {
  return (
    <C2CCreateListing />
  );
}

export const Route = createFileRoute("/_crm/dashboard/c2c/create/")({
  component: RouteComponent,
});
