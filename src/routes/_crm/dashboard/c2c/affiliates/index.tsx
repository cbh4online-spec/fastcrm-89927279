import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const C2CAffiliateCenter = lazy(() => import("@/pages/c2c/C2CAffiliateCenter"));

function RouteComponent() {
  return (
    <C2CAffiliateCenter />
  );
}

export const Route = createFileRoute("/_crm/dashboard/c2c/affiliates/")({
  component: RouteComponent,
});
