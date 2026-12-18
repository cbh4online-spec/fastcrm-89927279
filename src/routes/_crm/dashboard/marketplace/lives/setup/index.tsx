import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const C2CGoLiveSetup = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/c2c/C2CGoLiveSetup")));

function RouteComponent() {
  return (
    <C2CGoLiveSetup />
  );
}

export const Route = createFileRoute("/_crm/dashboard/marketplace/lives/setup/")({
  component: RouteComponent,
});
