import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const Payments = lazy(() => import("@/pages/Payments"));

function RouteComponent() {
  return (
    <Payments />
  );
}

export const Route = createFileRoute("/_crm/dashboard/payments/")({
  component: RouteComponent,
});
