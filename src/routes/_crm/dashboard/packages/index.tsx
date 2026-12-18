import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const Packages = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/Packages")));

function RouteComponent() {
  return (
    <Packages />
  );
}

export const Route = createFileRoute("/_crm/dashboard/packages/")({
  component: RouteComponent,
});
