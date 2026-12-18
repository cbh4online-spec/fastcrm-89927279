import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const EmailCampaignsPage = lazy(() => import("@/pages/EmailCampaignsPage"));

function RouteComponent() {
  return (
    <EmailCampaignsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/email-campaigns/")({
  component: RouteComponent,
});
