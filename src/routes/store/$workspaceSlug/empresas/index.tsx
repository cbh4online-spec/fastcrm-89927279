import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const StoreBusinessPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/store/StoreBusinessPage")));

function RouteComponent() {
  return (
    <StoreBusinessPage />
  );
}

export const Route = createFileRoute("/store/$workspaceSlug/empresas/")({
  component: RouteComponent,
});
