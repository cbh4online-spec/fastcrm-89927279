import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { SJLayout } from "@/components/student-journey";
import { lazy } from "react";

const SJDashboard = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/student-journey/SJDashboard")));

function RouteComponent() {
  return (
    <SJLayout><SJDashboard /></SJLayout>
  );
}

export const Route = createFileRoute("/_crm/dashboard/student-journey/")({
  component: RouteComponent,
});
