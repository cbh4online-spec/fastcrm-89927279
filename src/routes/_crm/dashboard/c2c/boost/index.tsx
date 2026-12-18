import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const C2CSellerBoost = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/c2c/C2CSellerBoost")));

function RouteComponent() {
  return (
    <C2CSellerBoost />
  );
}

export const Route = createFileRoute("/_crm/dashboard/c2c/boost/")({
  component: RouteComponent,
});
