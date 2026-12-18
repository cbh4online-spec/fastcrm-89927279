import { createFileRoute } from "@tanstack/react-router";
import { lazy } from "react";

const InstagramLooterPage = lazy(() => import("@/pages/dashboard/InstagramLooterPage"));

function RouteComponent() {
  return (
    <InstagramLooterPage />
  );
}

export const Route = createFileRoute("/_crm/dashboard/instagram-looter/$tab/")({
  component: RouteComponent,
});
