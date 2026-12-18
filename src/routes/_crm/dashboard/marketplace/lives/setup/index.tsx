import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const C2CGoLiveSetup = lazy(() => import("@/pages/c2c/C2CGoLiveSetup"));

function RouteComponent() {
  return (
    <C2CGoLiveSetup />
  );
}

export const Route = createFileRoute("/_crm/dashboard/marketplace/lives/setup/")({
  component: RouteComponent,
});
