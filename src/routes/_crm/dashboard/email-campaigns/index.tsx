import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const EmailCampaignsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/EmailCampaignsPage")));

function RouteComponent() {
  return (
    <EmailCampaignsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/email-campaigns/")({
  component: RouteComponent,
});
