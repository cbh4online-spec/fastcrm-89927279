import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const DunningSequencesPage = lazy(() => import("@/modules/collections/pages/DunningSequencesPage"));

function RouteComponent() {
  return (
    <DunningSequencesPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/collections/sequences/")({
  component: RouteComponent,
});
