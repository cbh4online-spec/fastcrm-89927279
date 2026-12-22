import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const StorePage = lazy(() =>
  import.meta.env.SSR
    ? (ssrPageStub as never)
    : import("@/pages/store/StorePage"),
);

function RouteComponent() {
  return <StorePage />;
}

export const Route = createFileRoute(
  "/store/$workspaceSlug/categoria/$categorySlug/",
)({
  component: RouteComponent,
});
