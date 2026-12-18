import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const PublicOnboardingPortalPage = lazy(() => import("@/pages/PublicOnboardingPortalPage"));

function RouteComponent() {
  return (
    <PublicOnboardingPortalPage />
  );
}

export const Route = createFileRoute("/portal/onboarding/$token/")({
  component: RouteComponent,
});
