import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const OnboardingProjectDetailPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/OnboardingProjectDetailPage")));

function RouteComponent() {
  return (
    <OnboardingProjectDetailPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/onboarding/$id/")({
  component: RouteComponent,
});
