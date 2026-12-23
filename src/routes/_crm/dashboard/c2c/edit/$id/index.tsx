import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const C2CEditListing = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/c2c/C2CEditListing")));

function RouteComponent() {
  return (
    <C2CEditListing />
  );
}

export const Route = createFileRoute("/_crm/dashboard/c2c/edit/$id/")({
  component: RouteComponent,
});
