import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const SafTImportPage = lazy(() => import("@/pages/imports/SafTImportPage"));

function RouteComponent() {
  return (
    <SafTImportPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/imports/saft/")({
  component: RouteComponent,
});
