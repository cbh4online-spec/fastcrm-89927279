import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const PublicProductSheet = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/PublicProductSheet")));

function RouteComponent() {
  return (
    <PublicProductSheet />
  );
}

export const Route = createFileRoute("/_crm/product/$slug/")({
  component: RouteComponent,
});
