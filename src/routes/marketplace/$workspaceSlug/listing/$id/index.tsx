import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const C2CPublicListingDetail = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/c2c/C2CPublicListingDetail")));

function RouteComponent() {
  return (
    <C2CPublicListingDetail />
  );
}

export const Route = createFileRoute("/marketplace/$workspaceSlug/listing/$id/")({
  component: RouteComponent,
});
