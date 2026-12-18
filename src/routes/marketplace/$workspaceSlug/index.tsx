import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const C2CPublicMarketplace = lazy(() => import("@/pages/c2c/C2CPublicMarketplace"));

function RouteComponent() {
  return (
    <C2CPublicMarketplace />
  );
}

export const Route = createFileRoute("/marketplace/$workspaceSlug/")({
  component: RouteComponent,
});
