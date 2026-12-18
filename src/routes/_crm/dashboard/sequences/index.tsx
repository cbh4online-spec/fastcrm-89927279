import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const Sequences = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/Sequences")));

function RouteComponent() {
  return (
    <Sequences />
  );
}

export const Route = createFileRoute("/_crm/dashboard/sequences/")({
  component: RouteComponent,
});
