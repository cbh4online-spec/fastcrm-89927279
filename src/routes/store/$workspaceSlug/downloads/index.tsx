import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const StoreDigitalAssetsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/store/StoreDigitalAssetsPage")));

function RouteComponent() {
  return (
    <StoreDigitalAssetsPage />
  );
}

export const Route = createFileRoute("/store/$workspaceSlug/downloads/")({
  component: RouteComponent,
});
