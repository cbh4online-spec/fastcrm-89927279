import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const StoreSuccessPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/store/StoreSuccessPage")));

function RouteComponent() {
  return (
    <StoreSuccessPage />
  );
}

export const Route = createFileRoute("/store/$workspaceSlug/success/")({
  component: RouteComponent,
});
