import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const C2CPublicSearchPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/c2c/C2CPublicSearchPage")));

function RouteComponent() {
  return (
    <C2CPublicSearchPage />
  );
}

export const Route = createFileRoute("/marketplace/$workspaceSlug/search/")({
  component: RouteComponent,
});
