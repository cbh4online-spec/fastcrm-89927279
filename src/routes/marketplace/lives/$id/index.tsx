import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const GlobalLiveViewer = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/c2c/GlobalLiveViewer")));

function RouteComponent() {
  return (
    <GlobalLiveViewer />
  );
}

export const Route = createFileRoute("/marketplace/lives/$id/")({
  component: RouteComponent,
});
