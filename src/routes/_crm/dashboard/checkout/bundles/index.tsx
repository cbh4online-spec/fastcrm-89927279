import { createFileRoute } from "@tanstack/react-router";
import { type ReactNode, lazy } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";

const CheckoutBundlesPage = lazy(() => import("@/pages/dashboard/checkout/CheckoutBundlesPage"));

/** Envolve cada página de checkout no layout do dashboard (barra lateral + topbar). */
const shell = (children: ReactNode) => <DashboardLayout>{children}</DashboardLayout>;

function RouteComponent() {
  return (
    shell(<CheckoutBundlesPage />)
  );
}

export const Route = createFileRoute("/_crm/dashboard/checkout/bundles/")({
  component: RouteComponent,
});
