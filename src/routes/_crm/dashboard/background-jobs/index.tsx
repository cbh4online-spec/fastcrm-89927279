import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const BackgroundJobsPage = lazy(() => import("@/pages/BackgroundJobsPage"));

function RouteComponent() {
  return (
    <BackgroundJobsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/background-jobs/")({
  component: RouteComponent,
});
