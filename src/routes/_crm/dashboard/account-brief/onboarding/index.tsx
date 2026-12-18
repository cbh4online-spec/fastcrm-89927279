import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const AccountBriefOnboardingPage = lazy(() => import("@/pages/AccountBriefOnboardingPage"));

function RouteComponent() {
  return (
    <AccountBriefOnboardingPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/account-brief/onboarding/")({
  component: RouteComponent,
});
