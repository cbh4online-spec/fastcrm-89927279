import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const SchedulingPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/SchedulingPage")));

function RouteComponent() {
  return (
    <SchedulingPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/scheduling/")({
  component: RouteComponent,
});
