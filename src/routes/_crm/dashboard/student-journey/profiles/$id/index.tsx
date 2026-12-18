import { createFileRoute } from "@tanstack/react-router";
import { SJLayout } from "@/components/student-journey";
import { lazy } from "react";

const SJProfileDetail = lazy(() => import("@/pages/student-journey/SJProfileDetail"));

function RouteComponent() {
  return (
    <SJLayout><SJProfileDetail /></SJLayout>
  );
}

export const Route = createFileRoute("/_crm/dashboard/student-journey/profiles/$id/")({
  component: RouteComponent,
});
