import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const SystemHealthPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/SystemHealthPage")));

function RouteComponent() {
  return (
    <SystemHealthPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/system/health/")({
  component: RouteComponent,
});
