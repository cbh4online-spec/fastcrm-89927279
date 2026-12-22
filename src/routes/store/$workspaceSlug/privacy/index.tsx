import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const StoreLegalTextPage = lazy(() =>
  import.meta.env.SSR
    ? (ssrPageStub as never)
    : import("@/pages/store/StoreLegalTextPage"),
);

function RouteComponent() {
  return <StoreLegalTextPage page="privacy" />;
}

export const Route = createFileRoute("/store/$workspaceSlug/privacy/")({
  component: RouteComponent,
});
