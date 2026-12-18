import { createFileRoute } from "@tanstack/react-router";
import { type ReactNode, lazy } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";

const ABTestsPage = lazy(() => import("@/pages/dashboard/checkout/ABTestsPage"));

/** Envolve cada página de checkout no layout do dashboard (barra lateral + topbar). */
const shell = (children: ReactNode) => <DashboardLayout>{children}</DashboardLayout>;

function RouteComponent() {
  return (
    shell(<ABTestsPage />)
  );
}

export const Route = createFileRoute("/_crm/dashboard/checkout/ab-tests/")({
  component: RouteComponent,
});
