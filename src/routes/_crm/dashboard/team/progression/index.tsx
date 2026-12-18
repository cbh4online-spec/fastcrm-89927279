import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const TeamProgressionPage = lazy(() => import("@/pages/team/TeamProgressionPage"));

function RouteComponent() {
  return (
    <TeamProgressionPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/team/progression/")({
  component: RouteComponent,
});
