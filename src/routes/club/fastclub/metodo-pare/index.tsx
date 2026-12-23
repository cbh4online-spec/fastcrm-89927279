import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const MetodoParePage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/fastclub/MetodoParePage")));

function RouteComponent() {
  return (
    <MetodoParePage />
  );
}

export const Route = createFileRoute("/club/fastclub/metodo-pare/")({
  component: RouteComponent,
});
