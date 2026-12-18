import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const AdsResultsPage = lazy(() => import("@/pages/dashboard/AdsResultsPage"));

function RouteComponent() {
  return (
    <AdsResultsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/leads/anuncios/")({
  component: RouteComponent,
});
