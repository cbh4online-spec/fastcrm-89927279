import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ResetPassword = lazy(() => import("@/pages/ResetPassword"));

function RouteComponent() {
  return (
    <ResetPassword />
  );
}

export const Route = createFileRoute("/_crm/reset-password/")({
  component: RouteComponent,
});
