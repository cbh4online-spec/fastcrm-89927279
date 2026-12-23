import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const MobileQuickProductCreate = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/MobileQuickProductCreate")));

function RouteComponent() {
  return (
    <MobileQuickProductCreate />
  );
}

export const Route = createFileRoute("/_crm/dashboard/products/quick-create/$")({
  component: RouteComponent,
});
