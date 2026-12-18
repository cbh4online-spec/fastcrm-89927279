import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const C2CSellerInviteActivation = lazy(() => import("@/pages/c2c/C2CSellerInviteActivation"));

function RouteComponent() {
  return (
    <C2CSellerInviteActivation />
  );
}

export const Route = createFileRoute("/marketplace/$workspaceSlug/invite/$token/")({
  component: RouteComponent,
});
