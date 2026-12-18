import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const MyPlanPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/MyPlanPage")));

function RouteComponent() {
  return (
    <MyPlanPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/settings/plan/")({
  component: RouteComponent,
});
