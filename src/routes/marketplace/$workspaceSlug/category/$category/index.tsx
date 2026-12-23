import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const C2CPublicCategoryPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/c2c/C2CPublicCategoryPage")));

function RouteComponent() {
  return (
    <C2CPublicCategoryPage />
  );
}

export const Route = createFileRoute("/marketplace/$workspaceSlug/category/$category/")({
  component: RouteComponent,
});
