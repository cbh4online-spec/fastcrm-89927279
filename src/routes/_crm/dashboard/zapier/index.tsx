import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const ZapierPage = lazy(() => import("@/pages/ZapierPage"));

function RouteComponent() {
  return (
    <ZapierPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/zapier/")({
  component: RouteComponent,
});
