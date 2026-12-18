import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const CreditIntermediation = lazy(() => import("@/pages/CreditIntermediation"));

function RouteComponent() {
  return (
    <CreditIntermediation />
  );
}

export const Route = createFileRoute("/_crm/dashboard/credit/")({
  component: RouteComponent,
});
