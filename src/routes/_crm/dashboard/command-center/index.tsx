import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const CommandCenter = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/CommandCenter")));

function RouteComponent() {
  return (
    <CommandCenter />
  );
}

export const Route = createFileRoute("/_crm/dashboard/command-center/")({
  component: RouteComponent,
});
