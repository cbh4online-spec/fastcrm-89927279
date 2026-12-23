import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const C2CDisputesPage = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/c2c/C2CDisputesPage")));

function RouteComponent() {
  return (
    <C2CDisputesPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/c2c/disputes/")({
  component: RouteComponent,
});
