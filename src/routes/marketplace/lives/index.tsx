import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const GlobalLivesDiscovery = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/c2c/GlobalLivesDiscovery")));

function RouteComponent() {
  return (
    <GlobalLivesDiscovery />
  );
}

export const Route = createFileRoute("/marketplace/lives/")({
  component: RouteComponent,
});
