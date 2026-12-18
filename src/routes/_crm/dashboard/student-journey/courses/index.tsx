import { createFileRoute } from "@tanstack/react-router";
import { SJLayout } from "@/components/student-journey";
import { lazy } from "react";

const SJCourses = lazy(() => import("@/pages/student-journey/SJCourses"));

function RouteComponent() {
  return (
    <SJLayout><SJCourses /></SJLayout>
  );
}

export const Route = createFileRoute("/_crm/dashboard/student-journey/courses/")({
  component: RouteComponent,
});
