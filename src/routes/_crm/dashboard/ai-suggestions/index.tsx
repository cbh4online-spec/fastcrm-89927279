import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const AISuggestionsPage = lazy(() => import("@/pages/AISuggestionsPage"));

function RouteComponent() {
  return (
    <AISuggestionsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/ai-suggestions/")({
  component: RouteComponent,
});
