import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const C2CListingDetail = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/c2c/C2CListingDetail")));

function RouteComponent() {
  return (
    <C2CListingDetail />
  );
}

export const Route = createFileRoute("/_crm/dashboard/c2c/$id/")({
  component: RouteComponent,
});
