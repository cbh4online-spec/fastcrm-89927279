import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const OnboardingProjectDetailPage = lazy(() => import("@/pages/OnboardingProjectDetailPage"));

function RouteComponent() {
  return (
    <OnboardingProjectDetailPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/onboarding/$id/")({
  component: RouteComponent,
});
