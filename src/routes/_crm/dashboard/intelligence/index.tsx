import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const IntelligencePage = lazy(() => import("@/pages/IntelligencePage"));

function RouteComponent() {
  return (
    <IntelligencePage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/intelligence/")({
  component: RouteComponent,
});
