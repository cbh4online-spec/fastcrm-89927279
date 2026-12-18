import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const C2COrders = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/c2c/C2COrders")));

function RouteComponent() {
  return (
    <C2COrders />
  );
}

export const Route = createFileRoute("/_crm/dashboard/c2c/orders/")({
  component: RouteComponent,
});
