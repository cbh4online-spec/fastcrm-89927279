import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ProductivityPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/ProductivityPage")));

function RouteComponent() {
  return (
    <ProductivityPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/productivity/")({
  component: RouteComponent,
});
