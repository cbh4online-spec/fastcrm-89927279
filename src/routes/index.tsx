import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const HostAwareHome = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/HostAwareHome")));

function RouteComponent() {
  return (
    <HostAwareHome />
  );
}

export const Route = createFileRoute("/")({
  component: RouteComponent,
});
