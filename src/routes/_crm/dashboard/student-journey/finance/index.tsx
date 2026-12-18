import { createFileRoute } from "@tanstack/react-router";
import { SJLayout } from "@/components/student-journey";
import { lazy } from "react";

const SJFinance = lazy(() => import("@/pages/student-journey/SJFinance"));

function RouteComponent() {
  return (
    <SJLayout><SJFinance /></SJLayout>
  );
}

export const Route = createFileRoute("/_crm/dashboard/student-journey/finance/")({
  component: RouteComponent,
});
