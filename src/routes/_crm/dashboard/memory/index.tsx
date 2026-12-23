import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const MemoryCenterPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/MemoryCenterPage")));

function RouteComponent() {
  return (
    <MemoryCenterPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/memory/")({
  component: RouteComponent,
});
