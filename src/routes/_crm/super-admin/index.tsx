import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const SuperAdmin = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/SuperAdmin")));

function RouteComponent() {
  return (
    <SuperAdmin />
  );
}

export const Route = createFileRoute("/_crm/super-admin/")({
  component: RouteComponent,
});
