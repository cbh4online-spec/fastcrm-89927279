import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const StoreReturnsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/StoreReturnsPage")));

function RouteComponent() {
  return (
    <StoreReturnsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/store-returns/")({
  component: RouteComponent,
});
