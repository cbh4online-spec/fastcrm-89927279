import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const C2CNotifications = lazy(() => import("@/pages/c2c/C2CNotifications"));

function RouteComponent() {
  return (
    <C2CNotifications />
  );
}

export const Route = createFileRoute("/_crm/dashboard/c2c/notifications/")({
  component: RouteComponent,
});
