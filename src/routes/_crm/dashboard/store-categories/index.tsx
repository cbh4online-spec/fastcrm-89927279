import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const StoreCategoriesPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/StoreCategoriesPage")));

function RouteComponent() {
  return (
    <StoreCategoriesPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/store-categories/")({
  component: RouteComponent,
});
