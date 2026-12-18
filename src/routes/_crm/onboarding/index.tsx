import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const Onboarding = lazy(() => import("@/pages/Onboarding"));

function RouteComponent() {
  return (
    <Onboarding />
  );
}

export const Route = createFileRoute("/_crm/onboarding/")({
  component: RouteComponent,
});
