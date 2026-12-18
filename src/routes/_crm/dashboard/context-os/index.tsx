import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const ContextOSPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/ContextOSPage")));

function RouteComponent() {
  return (
    <ContextOSPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/context-os/")({
  component: RouteComponent,
});
