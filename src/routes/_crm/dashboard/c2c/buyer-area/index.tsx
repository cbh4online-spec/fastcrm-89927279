import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const C2CBuyerArea = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/c2c/C2CBuyerArea")));

function RouteComponent() {
  return (
    <C2CBuyerArea />
  );
}

export const Route = createFileRoute("/_crm/dashboard/c2c/buyer-area/")({
  component: RouteComponent,
});
