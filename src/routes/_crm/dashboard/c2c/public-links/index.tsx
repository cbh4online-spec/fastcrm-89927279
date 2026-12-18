import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const C2CPublicLinksManager = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/c2c/C2CPublicLinksManager")));

function RouteComponent() {
  return (
    <C2CPublicLinksManager />
  );
}

export const Route = createFileRoute("/_crm/dashboard/c2c/public-links/")({
  component: RouteComponent,
});
