import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const PublicOnboardingPortalPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/PublicOnboardingPortalPage")));

function RouteComponent() {
  return (
    <PublicOnboardingPortalPage />
  );
}

export const Route = createFileRoute("/portal/onboarding/$token/")({
  component: RouteComponent,
});
