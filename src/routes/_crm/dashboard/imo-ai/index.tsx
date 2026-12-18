import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const IMOAIPage = lazy(() => import("@/pages/IMOAIPage"));

function RouteComponent() {
  return (
    <IMOAIPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/imo-ai/")({
  component: RouteComponent,
});
