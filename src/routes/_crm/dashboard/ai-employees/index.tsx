import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const AIEmployeesPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/AIEmployeesPage")));

function RouteComponent() {
  return (
    <AIEmployeesPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/ai-employees/")({
  component: RouteComponent,
});
