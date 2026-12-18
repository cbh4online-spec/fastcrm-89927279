import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const StartTrialPage = lazy(() => import("@/pages/StartTrialPage"));

function RouteComponent() {
  return (
    <StartTrialPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/comecar-teste/")({
  component: RouteComponent,
});
