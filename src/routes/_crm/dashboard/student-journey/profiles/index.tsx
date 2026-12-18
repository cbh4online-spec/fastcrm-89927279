import { createFileRoute } from "@tanstack/react-router";
import { SJLayout } from "@/components/student-journey";
import { lazy } from "react";

const SJProfiles = lazy(() => import("@/pages/student-journey/SJProfiles"));

function RouteComponent() {
  return (
    <SJLayout><SJProfiles /></SJLayout>
  );
}

export const Route = createFileRoute("/_crm/dashboard/student-journey/profiles/")({
  component: RouteComponent,
});
