import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const C2CSellerTiersPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/c2c/C2CSellerTiersPage")));

function RouteComponent() {
  return (
    <C2CSellerTiersPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/c2c/tiers/")({
  component: RouteComponent,
});
