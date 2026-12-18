import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const AIUsagePage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/AIUsagePage")));

function RouteComponent() {
  return (
    <AIUsagePage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/ai-usage/")({
  component: RouteComponent,
});
