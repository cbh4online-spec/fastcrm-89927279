import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const StoreTemplatesPage = lazy(() => import("@/pages/StoreTemplatesPage"));

function RouteComponent() {
  return (
    <StoreTemplatesPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/store-templates/")({
  component: RouteComponent,
});
