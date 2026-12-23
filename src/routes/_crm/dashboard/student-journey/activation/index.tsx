import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { SJLayout } from "@/components/student-journey";
import { lazy } from "react";

const SJActivationDashboard = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/student-journey/SJActivationDashboard")));

function RouteComponent() {
  return (
    <SJLayout><SJActivationDashboard /></SJLayout>
  );
}

export const Route = createFileRoute("/_crm/dashboard/student-journey/activation/")({
  component: RouteComponent,
});
