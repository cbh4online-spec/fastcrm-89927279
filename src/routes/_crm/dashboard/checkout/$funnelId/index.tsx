import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { type ReactNode, lazy } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";

const CheckoutFunnelDetailPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/dashboard/checkout/CheckoutFunnelDetailPage")));

/** Envolve cada página de checkout no layout do dashboard (barra lateral + topbar). */
const shell = (children: ReactNode) => <DashboardLayout>{children}</DashboardLayout>;

function RouteComponent() {
  return (
    shell(<CheckoutFunnelDetailPage />)
  );
}

export const Route = createFileRoute("/_crm/dashboard/checkout/$funnelId/")({
  component: RouteComponent,
});
