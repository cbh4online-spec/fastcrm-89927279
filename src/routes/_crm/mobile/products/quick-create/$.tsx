import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const MobileQuickProductCreate = lazy(() => import("@/pages/MobileQuickProductCreate"));

function RouteComponent() {
  return (
    <MobileQuickProductCreate />
  );
}

export const Route = createFileRoute("/_crm/mobile/products/quick-create/$")({
  component: RouteComponent,
});
