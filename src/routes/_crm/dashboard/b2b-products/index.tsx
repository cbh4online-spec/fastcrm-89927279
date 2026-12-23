import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const Products = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/Products")));

function RouteComponent() {
  return (
    <Products />
  );
}

export const Route = createFileRoute("/_crm/dashboard/b2b-products/")({
  component: RouteComponent,
});
