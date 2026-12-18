import { createFileRoute } from "@tanstack/react-router";
import { type ReactNode, lazy } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";

const DynamicDiscountsPage = lazy(() => import("@/pages/dashboard/checkout/DynamicDiscountsPage"));

/** Envolve cada página de checkout no layout do dashboard (barra lateral + topbar). */
const shell = (children: ReactNode) => <DashboardLayout>{children}</DashboardLayout>;

function RouteComponent() {
  return (
    shell(<DynamicDiscountsPage />)
  );
}

export const Route = createFileRoute("/_crm/dashboard/checkout/discounts/")({
  component: RouteComponent,
});
