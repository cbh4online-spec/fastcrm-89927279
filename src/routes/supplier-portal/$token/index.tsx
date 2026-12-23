import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const SupplierPortalPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/procurement/SupplierPortalPage")));

function RouteComponent() {
  return (
    <SupplierPortalPage />
  );
}

export const Route = createFileRoute("/supplier-portal/$token/")({
  component: RouteComponent,
});
