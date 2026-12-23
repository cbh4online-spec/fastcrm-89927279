import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const AISuggestionsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/AISuggestionsPage")));

function RouteComponent() {
  return (
    <AISuggestionsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/ai-suggestions/")({
  component: RouteComponent,
});
