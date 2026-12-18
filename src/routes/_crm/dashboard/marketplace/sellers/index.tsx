import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const C2CSellersAdmin = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/c2c/C2CSellersAdmin")));

function RouteComponent() {
  return (
    <C2CSellersAdmin />
  );
}

export const Route = createFileRoute("/_crm/dashboard/marketplace/sellers/")({
  component: RouteComponent,
});
