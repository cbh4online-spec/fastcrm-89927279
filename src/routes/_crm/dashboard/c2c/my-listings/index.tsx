import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const C2CMyListings = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/c2c/C2CMyListings")));

function RouteComponent() {
  return (
    <C2CMyListings />
  );
}

export const Route = createFileRoute("/_crm/dashboard/c2c/my-listings/")({
  component: RouteComponent,
});
