import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const C2CMarketplace = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/c2c/C2CMarketplace")));

function RouteComponent() {
  return (
    <C2CMarketplace />
  );
}

export const Route = createFileRoute("/_crm/dashboard/c2c/")({
  component: RouteComponent,
});
