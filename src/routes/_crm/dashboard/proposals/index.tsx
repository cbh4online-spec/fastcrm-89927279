import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const Proposals = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/Proposals")));

function RouteComponent() {
  return (
    <Proposals />
  );
}

export const Route = createFileRoute("/_crm/dashboard/proposals/")({
  component: RouteComponent,
});
