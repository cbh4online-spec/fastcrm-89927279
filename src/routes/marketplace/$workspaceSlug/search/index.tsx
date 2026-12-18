import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const C2CPublicSearchPage = lazy(() => import("@/pages/c2c/C2CPublicSearchPage"));

function RouteComponent() {
  return (
    <C2CPublicSearchPage />
  );
}

export const Route = createFileRoute("/marketplace/$workspaceSlug/search/")({
  component: RouteComponent,
});
