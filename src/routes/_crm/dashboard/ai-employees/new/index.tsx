import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const AIEmployeeNewPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/AIEmployeeNewPage")));

function RouteComponent() {
  return (
    <AIEmployeeNewPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/ai-employees/new/")({
  component: RouteComponent,
});
