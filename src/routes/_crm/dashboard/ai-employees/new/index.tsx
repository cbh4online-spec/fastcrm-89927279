import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const AIEmployeeNewPage = lazy(() => import("@/pages/AIEmployeeNewPage"));

function RouteComponent() {
  return (
    <AIEmployeeNewPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/ai-employees/new/")({
  component: RouteComponent,
});
