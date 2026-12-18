import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const RenewalsPage = lazy(() => import("@/pages/RenewalsPage"));

function RouteComponent() {
  return (
    <RenewalsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/renewals/")({
  component: RouteComponent,
});
