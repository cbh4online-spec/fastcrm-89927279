import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const C2CContentModeration = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/c2c/C2CContentModeration")));

function RouteComponent() {
  return (
    <C2CContentModeration />
  );
}

export const Route = createFileRoute("/_crm/dashboard/marketplace/listings/")({
  component: RouteComponent,
});
