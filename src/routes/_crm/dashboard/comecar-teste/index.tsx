import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const StartTrialPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/StartTrialPage")));

function RouteComponent() {
  return (
    <StartTrialPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/comecar-teste/")({
  component: RouteComponent,
});
