import { createFileRoute } from "@tanstack/react-router";
import { SJLayout } from "@/components/student-journey";
import { lazy } from "react";

const SJHistoricalImport = lazy(() => import("@/pages/student-journey/SJHistoricalImport"));

function RouteComponent() {
  return (
    <SJLayout><SJHistoricalImport /></SJLayout>
  );
}

export const Route = createFileRoute("/_crm/dashboard/student-journey/import/")({
  component: RouteComponent,
});
