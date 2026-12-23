import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const StaticLandingRedirect = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/StaticLandingRedirect")));

function RouteComponent() {
  return (
    <StaticLandingRedirect />
  );
}

export const Route = createFileRoute("/a-quem-ligar/")({
  component: RouteComponent,
});
