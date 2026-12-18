import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const AIEmployeesPage = lazy(() => import("@/pages/AIEmployeesPage"));

function RouteComponent() {
  return (
    <AIEmployeesPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/ai-employees/")({
  component: RouteComponent,
});
