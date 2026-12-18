import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { SJLayout } from "@/components/student-journey";
import { lazy } from "react";

const SJCourses = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/student-journey/SJCourses")));

function RouteComponent() {
  return (
    <SJLayout><SJCourses /></SJLayout>
  );
}

export const Route = createFileRoute("/_crm/dashboard/student-journey/courses/")({
  component: RouteComponent,
});
