import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const OutreachActivityCenterPage = lazy(() => import("@/modules/outreach/pages/OutreachActivityCenterPage"));

function RouteComponent() {
  return (
    <OutreachActivityCenterPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/outreach/activity/")({
  component: RouteComponent,
});
