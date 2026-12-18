import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const Marketing = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/Marketing")));

function RouteComponent() {
  return (
    <Marketing />
  );
}

export const Route = createFileRoute("/_crm/dashboard/marketing/")({
  component: RouteComponent,
});
