import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const Groups = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/Groups")));

function RouteComponent() {
  return (
    <Groups />
  );
}

export const Route = createFileRoute("/_crm/dashboard/groups/")({
  component: RouteComponent,
});
