import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const OnboardingHubPage = lazy(() => import("@/pages/OnboardingHubPage"));

function RouteComponent() {
  return (
    <OnboardingHubPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/onboarding/")({
  component: RouteComponent,
});
