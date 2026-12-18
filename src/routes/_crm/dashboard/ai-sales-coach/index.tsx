import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const AISalesCoachPage = lazy(() => import("@/pages/AISalesCoachPage"));

function RouteComponent() {
  return (
    <AISalesCoachPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/ai-sales-coach/")({
  component: RouteComponent,
});
