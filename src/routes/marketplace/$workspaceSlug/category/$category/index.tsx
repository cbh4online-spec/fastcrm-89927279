import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const C2CPublicCategoryPage = lazy(() => import("@/pages/c2c/C2CPublicCategoryPage"));

function RouteComponent() {
  return (
    <C2CPublicCategoryPage />
  );
}

export const Route = createFileRoute("/marketplace/$workspaceSlug/category/$category/")({
  component: RouteComponent,
});
