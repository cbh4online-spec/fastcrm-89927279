import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const StoreProductsAdminPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/StoreProductsAdminPage")));

function RouteComponent() {
  return (
    <StoreProductsAdminPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/store-products/")({
  component: RouteComponent,
});
