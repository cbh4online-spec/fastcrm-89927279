import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const C2CModerationPage = lazy(() => import("@/pages/c2c/C2CModerationPage"));

function RouteComponent() {
  return (
    <C2CModerationPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/marketplace/moderation/")({
  component: RouteComponent,
});
