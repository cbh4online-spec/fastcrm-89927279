import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const MetaLeadFormsPage = lazy(() => import("@/pages/meta/MetaLeadFormsPage"));

function RouteComponent() {
  return (
    <MetaLeadFormsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/meta/lead-forms/")({
  component: RouteComponent,
});
