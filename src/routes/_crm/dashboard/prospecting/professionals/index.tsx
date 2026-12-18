import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ProfessionalProspecting = lazy(() => import("@/pages/ProfessionalProspecting"));

function RouteComponent() {
  return (
    <ProfessionalProspecting />
  );
}

export const Route = createFileRoute("/_crm/dashboard/prospecting/professionals/")({
  component: RouteComponent,
});
