import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const SuppressionsPage = lazy(() => import("@/pages/SuppressionsPage"));

function RouteComponent() {
  return (
    <SuppressionsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/email-campaigns/suppressions/")({
  component: RouteComponent,
});
