import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const OnboardingHubPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/OnboardingHubPage")));

function RouteComponent() {
  return (
    <OnboardingHubPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/onboarding/")({
  component: RouteComponent,
});
