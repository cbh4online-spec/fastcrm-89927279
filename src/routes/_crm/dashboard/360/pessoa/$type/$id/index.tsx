import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const R360PersonPage = lazy(() => import("@/pages/dashboard/R360PersonPage"));

function RouteComponent() {
  return (
    <R360PersonPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/360/pessoa/$type/$id/")({
  component: RouteComponent,
});
