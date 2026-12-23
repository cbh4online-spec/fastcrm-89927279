import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const C2CSponsorAdmin = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/c2c/C2CSponsorAdmin")));

function RouteComponent() {
  return (
    <C2CSponsorAdmin />
  );
}

export const Route = createFileRoute("/_crm/dashboard/c2c/sponsors/")({
  component: RouteComponent,
});
