import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const SuppliersPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/procurement/SuppliersPage")));

function RouteComponent() {
  return (
    <SuppliersPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/procurement/suppliers/")({
  component: RouteComponent,
});
