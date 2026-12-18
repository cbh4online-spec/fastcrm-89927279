import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const C2CVerificationPage = lazy(() => import("@/pages/c2c/C2CVerificationPage"));

function RouteComponent() {
  return (
    <C2CVerificationPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/c2c/verification/")({
  component: RouteComponent,
});
