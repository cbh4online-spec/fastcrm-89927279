import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const C2CLoyaltyProgram = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/c2c/C2CLoyaltyProgram")));

function RouteComponent() {
  return (
    <C2CLoyaltyProgram />
  );
}

export const Route = createFileRoute("/_crm/dashboard/c2c/loyalty/")({
  component: RouteComponent,
});
