import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const AIEmployeeDetailPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/AIEmployeeDetailPage")));

function RouteComponent() {
  return (
    <AIEmployeeDetailPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/ai-employees/$botId/analytics/")({
  component: RouteComponent,
});
