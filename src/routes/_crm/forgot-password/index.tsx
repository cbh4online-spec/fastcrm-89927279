import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ForgotPassword = lazy(() => import("@/pages/ForgotPassword"));

function RouteComponent() {
  return (
    <ForgotPassword />
  );
}

export const Route = createFileRoute("/_crm/forgot-password/")({
  component: RouteComponent,
});
