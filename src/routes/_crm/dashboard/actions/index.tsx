import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ActionExecutionsPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/ActionExecutionsPage")));

function RouteComponent() {
  return (
    <ActionExecutionsPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/actions/")({
  component: RouteComponent,
});
