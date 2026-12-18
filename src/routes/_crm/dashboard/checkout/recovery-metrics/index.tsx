import { createFileRoute } from "@tanstack/react-router";
import { type ReactNode, lazy } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";

const RecoveryMetricsPage = lazy(() => import("@/pages/dashboard/checkout/RecoveryMetricsPage"));

/** Envolve cada página de checkout no layout do dashboard (barra lateral + topbar). */
const shell = (children: ReactNode) => <DashboardLayout>{children}</DashboardLayout>;

function RouteComponent() {
  return (
    shell(<RecoveryMetricsPage />)
  );
}

export const Route = createFileRoute("/_crm/dashboard/checkout/recovery-metrics/")({
  component: RouteComponent,
});
