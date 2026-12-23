import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const AIOperationsCenterPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/AIOperationsCenterPage")));

function RouteComponent() {
  return (
    <AIOperationsCenterPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/ai-operations/")({
  component: RouteComponent,
});
