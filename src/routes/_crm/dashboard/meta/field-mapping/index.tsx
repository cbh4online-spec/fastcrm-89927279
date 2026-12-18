import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const MetaFieldMappingPage = lazy(() => import("@/pages/meta/MetaFieldMappingPage"));

function RouteComponent() {
  return (
    <MetaFieldMappingPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/meta/field-mapping/")({
  component: RouteComponent,
});
