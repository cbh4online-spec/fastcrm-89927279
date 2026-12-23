import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const FastMatchDiscoveryPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/fastmatch/FastMatchDiscoveryPage")));

function RouteComponent() {
  return (
    <FastMatchDiscoveryPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/fastmatch/")({
  component: RouteComponent,
});
