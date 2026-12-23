import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { SJLayout } from "@/components/student-journey";
import { lazy } from "react";

const SJAdmissions = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/student-journey/SJAdmissions")));

function RouteComponent() {
  return (
    <SJLayout><SJAdmissions /></SJLayout>
  );
}

export const Route = createFileRoute("/_crm/dashboard/student-journey/admissions/")({
  component: RouteComponent,
});
