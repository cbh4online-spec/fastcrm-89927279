import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const StoreCouponsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/StoreCouponsPage")));

function RouteComponent() {
  return (
    <StoreCouponsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/store-coupons/")({
  component: RouteComponent,
});
