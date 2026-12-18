import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const CompanyDetail = lazy(() => import("@/pages/CompanyDetail"));

function RouteComponent() {
  return (
    <CompanyDetail />
  );
}

export const Route = createFileRoute("/_crm/dashboard/companies/$id/")({
  component: RouteComponent,
});
