import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const StoreRecoverCartPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/store/StoreRecoverCartPage")));

function RouteComponent() {
  return (
    <StoreRecoverCartPage />
  );
}

export const Route = createFileRoute("/store/$workspaceSlug/recover/$token/")({
  component: RouteComponent,
});
