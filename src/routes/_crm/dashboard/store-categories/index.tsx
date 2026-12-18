import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const StoreCategoriesPage = lazy(() => import("@/pages/StoreCategoriesPage"));

function RouteComponent() {
  return (
    <StoreCategoriesPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/store-categories/")({
  component: RouteComponent,
});
