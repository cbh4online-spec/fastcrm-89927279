import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const Imports = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/Imports")));

function RouteComponent() {
  return (
    <Imports />
  );
}

export const Route = createFileRoute("/_crm/dashboard/imports/")({
  component: RouteComponent,
});
