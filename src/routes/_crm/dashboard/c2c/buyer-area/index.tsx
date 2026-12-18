import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const C2CBuyerArea = lazy(() => import("@/pages/c2c/C2CBuyerArea"));

function RouteComponent() {
  return (
    <C2CBuyerArea />
  );
}

export const Route = createFileRoute("/_crm/dashboard/c2c/buyer-area/")({
  component: RouteComponent,
});
