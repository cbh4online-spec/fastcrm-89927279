import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const C2CPublicMarketplace = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/c2c/C2CPublicMarketplace")));

function RouteComponent() {
  return (
    <C2CPublicMarketplace />
  );
}

export const Route = createFileRoute("/marketplace/$workspaceSlug/")({
  component: RouteComponent,
});
