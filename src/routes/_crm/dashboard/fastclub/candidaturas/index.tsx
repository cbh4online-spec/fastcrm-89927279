import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const FastClubApplicationsPage = lazy(() => import("@/pages/fastclub/FastClubApplicationsPage"));

function RouteComponent() {
  return (
    <FastClubApplicationsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/fastclub/candidaturas/")({
  component: RouteComponent,
});
