import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const AffiliateAdminPage = lazy(() => import("@/pages/AffiliateAdminPage"));

function RouteComponent() {
  return (
    <AffiliateAdminPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/affiliates/admin/")({
  component: RouteComponent,
});
