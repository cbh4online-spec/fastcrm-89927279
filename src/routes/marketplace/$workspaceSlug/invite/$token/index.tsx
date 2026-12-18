import { createFileRoute } from "@tanstack/react-router";
import { ssrPageStub } from "@/lib/ssr-page-stub";
import { lazy } from "react";

const C2CSellerInviteActivation = lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/c2c/C2CSellerInviteActivation")));

function RouteComponent() {
  return (
    <C2CSellerInviteActivation />
  );
}

export const Route = createFileRoute("/marketplace/$workspaceSlug/invite/$token/")({
  component: RouteComponent,
});
