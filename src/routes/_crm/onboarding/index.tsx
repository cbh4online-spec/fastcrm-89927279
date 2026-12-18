import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const Onboarding = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/Onboarding")));

function RouteComponent() {
  return (
    <Onboarding />
  );
}

export const Route = createFileRoute("/_crm/onboarding/")({
  component: RouteComponent,
});
