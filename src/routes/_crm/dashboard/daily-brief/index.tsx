import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const DailyBriefPage = lazy(() => import("@/pages/DailyBriefPage"));

function RouteComponent() {
  return (
    <DailyBriefPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/daily-brief/")({
  component: RouteComponent,
});
