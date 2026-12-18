import { createFileRoute } from "@tanstack/react-router";
import { type ReactNode, lazy } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";

const AbandonedCartsPage = lazy(() => import("@/pages/dashboard/checkout/AbandonedCartsPage"));

/** Envolve cada página de checkout no layout do dashboard (barra lateral + topbar). */
const shell = (children: ReactNode) => <DashboardLayout>{children}</DashboardLayout>;

function RouteComponent() {
  return (
    shell(<AbandonedCartsPage />)
  );
}

export const Route = createFileRoute("/_crm/dashboard/checkout/abandoned/")({
  component: RouteComponent,
});
