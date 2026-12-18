import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const C2CContentModeration = lazy(() => import("@/pages/c2c/C2CContentModeration"));

function RouteComponent() {
  return (
    <C2CContentModeration />
  );
}

export const Route = createFileRoute("/_crm/dashboard/marketplace/listings/")({
  component: RouteComponent,
});
