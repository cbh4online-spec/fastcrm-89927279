import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const Auth = lazy(() => import("@/pages/Auth"));

function RouteComponent() {
  return (
    <Auth />
  );
}

export const Route = createFileRoute("/_crm/auth/")({
  component: RouteComponent,
});
