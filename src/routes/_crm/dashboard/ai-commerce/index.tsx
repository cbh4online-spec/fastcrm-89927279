import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const AICommercePage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/AICommercePage")));

function RouteComponent() {
  return (
    <AICommercePage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/ai-commerce/")({
  component: RouteComponent,
});
