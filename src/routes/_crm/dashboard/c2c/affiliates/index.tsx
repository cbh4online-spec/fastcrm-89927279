import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const C2CAffiliateCenter = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/c2c/C2CAffiliateCenter")));

function RouteComponent() {
  return (
    <C2CAffiliateCenter />
  );
}

export const Route = createFileRoute("/_crm/dashboard/c2c/affiliates/")({
  component: RouteComponent,
});
