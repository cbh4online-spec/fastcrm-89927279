import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const C2CSellerArea = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/c2c/C2CSellerArea")));

function RouteComponent() {
  return (
    <C2CSellerArea />
  );
}

export const Route = createFileRoute("/_crm/dashboard/c2c/seller-area/")({
  component: RouteComponent,
});
