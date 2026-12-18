import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const Settings = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/Settings")));

function RouteComponent() {
  return (
    <Settings />
  );
}

export const Route = createFileRoute("/_crm/settings/$section/")({
  component: RouteComponent,
});
