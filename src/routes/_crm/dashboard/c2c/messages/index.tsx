import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const C2CMessages = lazy(() => import("@/pages/c2c/C2CMessages"));

function RouteComponent() {
  return (
    <C2CMessages />
  );
}

export const Route = createFileRoute("/_crm/dashboard/c2c/messages/")({
  component: RouteComponent,
});
