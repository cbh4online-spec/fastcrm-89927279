import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const PublicLandingPage = lazy(() => import("@/pages/PublicLandingPage"));

function RouteComponent() {
  return (
    <PublicLandingPage />
  );
}

export const Route = createFileRoute("/_crm/p/$workspaceSlug/$pageSlug/")({
  component: RouteComponent,
});
