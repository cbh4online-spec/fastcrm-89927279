import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const SEOAdminPage = lazy(() => import("@/pages/dashboard/seo"));

function RouteComponent() {
  return (
    <SEOAdminPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/seo/")({
  component: RouteComponent,
});
