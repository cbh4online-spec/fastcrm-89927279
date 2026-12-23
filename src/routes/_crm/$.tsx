import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const NotFound = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/NotFound")));

function RouteComponent() {
  return (
    <NotFound />
  );
}

export const Route = createFileRoute("/_crm/$")({
  component: RouteComponent,
});
