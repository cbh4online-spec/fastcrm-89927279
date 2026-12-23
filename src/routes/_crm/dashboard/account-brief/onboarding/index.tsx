import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const AccountBriefOnboardingPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/AccountBriefOnboardingPage")));

function RouteComponent() {
  return (
    <AccountBriefOnboardingPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/account-brief/onboarding/")({
  component: RouteComponent,
});
